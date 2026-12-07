/**
 * PWA install + update state, patterned after Kakitori's pwa.ts.
 * Install UI works everywhere; service-worker updates run in production builds.
 */

import { BASE_PATH, withBase } from "@/lib/paths";

export type OfflineState = "unsupported" | "pending" | "failed" | "ready";
export type InstallState =
  | "installed"
  | "prompt"
  | "ios"
  | "embedded"
  | "manual";
export type IosBrowser = "safari" | "chrome" | "firefox" | "edge";
export type UpdatePhase = "none" | "downloading" | "ready" | "applying";
export type UpdateCheck = "unsupported" | "offline" | "current" | "found";

export type Progress = { done: number; total: number };

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface WorkerMessage {
  type?: "ACTIVE" | "STATE" | "PROGRESS";
  build?: string;
  fresh?: boolean;
  done?: number;
  total?: number;
}

const BUILD_ID =
  typeof process !== "undefined" && process.env.NEXT_PUBLIC_BUILD_ID
    ? process.env.NEXT_PUBLIC_BUILD_ID
    : "shumi-dev";

/** Absolute under the site root, including GitHub Pages `/shumi`.
 * No query string: build id is stamped into sw.js at deploy time so update()
 * sees new bytes (Kakitori). A ?v= pin would keep checking the old URL. */
const WORKER = withBase("/sw.js");
const WORKER_SCOPE = BASE_PATH ? `${BASE_PATH}/` : "/";
const INSTALL_LATER_KEY = "shumi-install-later";
export const INSTALL_LATER_MS = 14 * 24 * 60 * 60 * 1000;

const supported =
  typeof window !== "undefined" &&
  process.env.NODE_ENV === "production" &&
  "serviceWorker" in navigator;

let offline: OfflineState = supported ? "pending" : "unsupported";
let registration: ServiceWorkerRegistration | null = null;
let waiting: ServiceWorker | null = null;
let stale = false;
let reloadAsked = false;
let downloading = false;
let download: Progress | null = null;
let postponed = false;
let installPrompt: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();

const emit = () => {
  for (const listener of listeners) listener();
};

export function onPwaChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const offlineState = (): OfflineState => offline;
export const updateReady = (): boolean => waiting !== null || stale;
export const updatedElsewhere = (): boolean => stale;
export const downloadProgress = (): Progress | null => download;
export const updatePostponed = (): boolean => postponed;
export const buildId = (): string => BUILD_ID;

export function updatePhase(): UpdatePhase {
  if (reloadAsked) return "applying";
  if (updateReady()) return "ready";
  return downloading ? "downloading" : "none";
}

export function postponeUpdate(): void {
  postponed = true;
  emit();
}

/** Drop Cache Storage entries, then reload so we do not revive the old shell. */
async function hardReload(): Promise<void> {
  try {
    if ("caches" in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    }
  } catch {
    // Still reload — better a soft refresh than a stuck banner.
  }
  const url = new URL(location.href);
  url.searchParams.delete("shumi_refresh");
  url.searchParams.set("shumi_refresh", String(Date.now()));
  location.replace(`${url.pathname}${url.search}${url.hash}`);
}

export function applyUpdate(): void {
  const worker = waiting ?? registration?.waiting ?? null;
  reloadAsked = true;
  emit();
  if (worker) {
    worker.postMessage({ type: "SKIP_WAITING" });
    // controllerchange normally reloads; this is the safety net.
    window.setTimeout(() => {
      void hardReload();
    }, 4000);
    return;
  }
  // New worker already active (this tab is just behind). Bust caches and reload.
  void hardReload();
}

export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    // iOS Safari
    ("standalone" in navigator &&
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone))
  );
}

export function isIOS(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

const agent = typeof navigator === "undefined" ? "" : navigator.userAgent || "";
const embedded =
  /\b(FBAN|FBAV|FB_IAB|Instagram|Line|MicroMessenger|TikTok|Twitter|Snapchat|GSA)\b/i.test(
    agent,
  );

export function iosBrowser(): IosBrowser {
  if (/CriOS/.test(agent)) return "chrome";
  if (/FxiOS/.test(agent)) return "firefox";
  if (/EdgiOS/.test(agent)) return "edge";
  return "safari";
}

export function installState(): InstallState {
  if (isStandalone()) return "installed";
  if (embedded) return "embedded";
  if (installPrompt) return "prompt";
  return isIOS() ? "ios" : "manual";
}

export async function promptInstall(): Promise<boolean> {
  const event = installPrompt;
  if (!event) return false;
  installPrompt = null;
  try {
    await event.prompt();
    const { outcome } = await event.userChoice;
    return outcome === "accepted";
  } catch {
    return false;
  } finally {
    emit();
  }
}

export function getInstallLaterUntil(): number {
  if (typeof window === "undefined") return 0;
  return Number(window.localStorage.getItem(INSTALL_LATER_KEY)) || 0;
}

export function snoozeInstall(): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(
    INSTALL_LATER_KEY,
    String(Date.now() + INSTALL_LATER_MS),
  );
  emit();
}

export function clearInstallSnooze(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(INSTALL_LATER_KEY);
  emit();
}

function onMessage(event: MessageEvent): void {
  const data = event.data as WorkerMessage | null;
  if (data?.type === "PROGRESS") {
    if (
      typeof data.done === "number" &&
      typeof data.total === "number" &&
      data.total > 0
    ) {
      download = { done: Math.min(data.done, data.total), total: data.total };
      // First install (no controller yet): surface progress on the update card.
      if (!navigator.serviceWorker.controller && !downloading) {
        downloading = true;
      }
      emit();
    }
    return;
  }
  if (data?.type !== "STATE" && data?.type !== "ACTIVE") return;
  offline = "ready";
  if (data.build && data.build !== BUILD_ID) {
    if (reloadAsked) {
      void hardReload();
      return;
    }
    // Controlling worker is newer than this document — tab needs a restart.
    stale = true;
    waiting = null;
    downloading = false;
  } else if (data.build && data.build === BUILD_ID) {
    stale = false;
    if (data.type === "ACTIVE" && data.fresh) {
      downloading = false;
      download = null;
      if (reloadAsked) {
        void hardReload();
        return;
      }
    }
  }
  emit();
}

function failed(): void {
  if (offline !== "pending") return;
  offline = "failed";
  emit();
}

function track(reg: ServiceWorkerRegistration): void {
  if (registration === reg) return;
  registration = reg;
  reg.active?.postMessage({ type: "STATE" });
  const watch = (worker: ServiceWorker | null): void => {
    if (!worker) return;
    const check = (): void => {
      const update = Boolean(navigator.serviceWorker.controller);
      if (worker.state === "installing" && update && !downloading) {
        downloading = true;
        download = null;
        emit();
        return;
      }
      if (worker.state === "redundant") {
        if (downloading) {
          downloading = false;
          download = null;
          emit();
        }
        failed();
        return;
      }
      if (worker.state !== "installed" || !update) return;
      window.setTimeout(() => {
        downloading = false;
        if (reg.waiting === worker) waiting = worker;
        emit();
      }, 1000);
    };
    worker.addEventListener("statechange", check);
    check();
  };
  watch(reg.waiting);
  watch(reg.installing);
  reg.addEventListener("updatefound", () => watch(reg.installing));
}

export async function retryOffline(): Promise<void> {
  if (!supported || offline !== "failed") return;
  offline = "pending";
  emit();
  try {
    const reg = await navigator.serviceWorker.register(WORKER, {
      scope: WORKER_SCOPE,
    });
    track(reg);
    if (!reg.installing && !reg.waiting) await reg.update();
  } catch {
    failed();
  }
}

export async function checkForUpdate(): Promise<UpdateCheck> {
  if (!supported || !registration) return "unsupported";
  if (updateReady()) return "found";
  try {
    const found = await new Promise<boolean>((resolve) => {
      let settled = false;
      const finish = (value: boolean) => {
        if (settled) return;
        settled = true;
        registration?.removeEventListener("updatefound", onFound);
        resolve(value);
      };
      const onFound = () => finish(true);
      registration!.addEventListener("updatefound", onFound);
      void registration!
        .update()
        .then(() => {
          // update() can resolve before installing is attached; give Safari a beat.
          window.setTimeout(() => {
            finish(
              Boolean(registration?.installing || registration?.waiting),
            );
          }, 400);
        })
        .catch(() => finish(false));
    });
    return found ? "found" : "current";
  } catch {
    return "offline";
  }
}

type ShumiWindow = Window & {
  __shumiPwaStarted?: boolean;
  __shumiEarlyInstall?: InstallPromptEvent | null;
};

function adoptEarlyInstall(): void {
  if (typeof window === "undefined") return;
  const early = (window as ShumiWindow).__shumiEarlyInstall;
  if (!early) return;
  installPrompt = early;
  (window as ShumiWindow).__shumiEarlyInstall = null;
  emit();
}

/** Call once from a client root. Safe to call multiple times. */
export function startPwa(): void {
  if (typeof window === "undefined") return;
  if ((window as ShumiWindow).__shumiPwaStarted) {
    adoptEarlyInstall();
    return;
  }
  (window as ShumiWindow).__shumiPwaStarted = true;

  adoptEarlyInstall();
  addEventListener("shumi-install-ready", () => {
    adoptEarlyInstall();
  });
  addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    installPrompt = event as InstallPromptEvent;
    emit();
  });
  addEventListener("appinstalled", () => {
    installPrompt = null;
    emit();
  });

  if (!supported) {
    offline = "unsupported";
    emit();
    return;
  }

  let reloading = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!reloadAsked || reloading) return;
    reloading = true;
    void hardReload();
  });
  navigator.serviceWorker.addEventListener("message", onMessage);
  navigator.serviceWorker
    .register(WORKER, { scope: WORKER_SCOPE })
    .then((reg) => {
      track(reg);
      void reg.update();
    })
    .catch(() => failed());
  navigator.serviceWorker.ready.then(track, () => {});
  addEventListener("online", () => void retryOffline());

  // Drop the refresh busting param once the new document is up.
  try {
    const url = new URL(location.href);
    if (url.searchParams.has("shumi_refresh")) {
      url.searchParams.delete("shumi_refresh");
      history.replaceState(history.state, "", `${url.pathname}${url.search}${url.hash}`);
    }
  } catch {
    // ignore
  }
}
