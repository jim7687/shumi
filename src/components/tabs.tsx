"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type MouseEvent,
  type ReactNode,
} from "react";
import { FadeShow } from "@/components/fade-show";
import { ActivityDetailView } from "@/views/activity-detail";
import { DashboardView } from "@/views/dashboard";
import { LibraryView } from "@/views/library";
import { WhatNextView } from "@/views/what-next";
import { SettingsView } from "@/views/settings";
import {
  activityIdFromPath,
  stripBase,
  withBase,
} from "@/lib/paths";

export const TAB_ITEMS = [
  { id: "home", href: "/", label: "Home" },
  { id: "library", href: "/library", label: "Library" },
  { id: "next", href: "/next", label: "Pick" },
  { id: "settings", href: "/settings", label: "Settings" },
] as const;

export type TabId = (typeof TAB_ITEMS)[number]["id"];

type TabsContextValue = {
  tab: TabId;
  activityId: string | null;
  /** False until the tab has been read from the URL after hydration. */
  synced: boolean;
  go: (tab: TabId) => void;
  openActivity: (id: string) => void;
  /** Leave the item page: back to where it was opened from, else Library. */
  closeActivity: () => void;
};

/** history.state marker for entries pushed by openActivity. */
const IN_APP_ACTIVITY = "shumiActivity";

const TabsContext = createContext<TabsContextValue | null>(null);

export function tabFromPath(pathname: string): TabId | null {
  const path = stripBase(pathname).replace(/\/$/, "") || "/";
  if (path === "/") return "home";
  if (path === "/library" || path.startsWith("/library/")) return "library";
  if (path === "/next" || path.startsWith("/next/")) return "next";
  // Old Hold tab URLs land on Library (On hold filter covers that use case).
  if (path === "/backlog" || path.startsWith("/backlog/")) return "library";
  if (path === "/settings" || path.startsWith("/settings/")) return "settings";
  return null;
}

function hrefForTab(tab: TabId): string {
  return TAB_ITEMS.find((t) => t.id === tab)?.href ?? "/";
}

/** Served URL of a tab, with base path and trailing slash. */
export function tabUrl(tab: TabId): string {
  const href = withBase(hrefForTab(tab));
  return href.endsWith("/") ? href : `${href}/`;
}

/** Served URL of an item page. */
export function activityUrl(id: string): string {
  return withBase(`/activity/${encodeURIComponent(id)}/`);
}

/** A plain left click we can handle in-app; anything else is the browser's. */
function isPlainClick(e: MouseEvent<HTMLAnchorElement>): boolean {
  return (
    e.button === 0 &&
    !e.metaKey &&
    !e.ctrlKey &&
    !e.shiftKey &&
    !e.altKey &&
    !e.defaultPrevented
  );
}

type AnchorProps = Omit<ComponentProps<"a">, "href">;

/**
 * A real link to a tab: opens in a new tab, copies, middle-clicks like any
 * link, and switches instantly on a normal click.
 */
export function TabLink({
  tab: target,
  search = "",
  onClick,
  ...props
}: AnchorProps & { tab: TabId; search?: string }) {
  const { go } = useTabs();
  return (
    <a
      {...props}
      href={tabUrl(target) + search}
      onClick={(e) => {
        onClick?.(e);
        if (!isPlainClick(e)) return;
        e.preventDefault();
        go(target);
      }}
    />
  );
}

/** A real link to an item page (see TabLink). */
export function ActivityLink({
  id,
  onClick,
  ...props
}: AnchorProps & { id: string }) {
  const { openActivity } = useTabs();
  return (
    <a
      {...props}
      href={activityUrl(id)}
      onClick={(e) => {
        onClick?.(e);
        if (!isPlainClick(e)) return;
        e.preventDefault();
        openActivity(id);
      }}
    />
  );
}

function readLocation(): { tab: TabId; activityId: string | null } {
  if (typeof window === "undefined") {
    return { tab: "home", activityId: null };
  }
  const path = window.location.pathname;
  const activityId = activityIdFromPath(path);
  return {
    // Item pages belong to the Library, so a direct link highlights it.
    tab: tabFromPath(path) ?? (activityId ? "library" : "home"),
    activityId,
  };
}

function consumeSpaRedirect(): void {
  if (typeof window === "undefined") return;
  const raw = sessionStorage.getItem("shumi-redirect");
  if (!raw) return;
  sessionStorage.removeItem("shumi-redirect");
  try {
    const url = new URL(raw, window.location.origin);
    window.history.replaceState({}, "", url.pathname + url.search + url.hash);
  } catch {
    // ignore bad redirect payload
  }
}

export function TabsProvider({ children }: { children: ReactNode }) {
  // Always start as home/null so SSR and the first client paint match.
  // Location is applied in useEffect after mount (and after SPA redirect).
  const [tab, setTab] = useState<TabId>("home");
  const [activityId, setActivityId] = useState<string | null>(null);
  const [synced, setSynced] = useState(false);
  // Scroll position of the list an item was opened from, restored on close.
  const returnScroll = useRef<number | null>(null);

  useEffect(() => {
    if (activityId || returnScroll.current == null) return;
    const y = returnScroll.current;
    returnScroll.current = null;
    requestAnimationFrame(() => window.scrollTo(0, y));
  }, [activityId]);

  const syncFromLocation = useCallback(() => {
    const next = readLocation();
    setTab(next.tab);
    setActivityId(next.activityId);
    setSynced(true);
  }, []);

  useEffect(() => {
    consumeSpaRedirect();
    // Defer so the first paint matches SSR (home), then sync from the URL.
    const id = window.setTimeout(() => syncFromLocation(), 0);
    const onPop = () => syncFromLocation();
    window.addEventListener("popstate", onPop);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("popstate", onPop);
    };
  }, [syncFromLocation]);

  const go = useCallback((next: TabId) => {
    setTab(next);
    setActivityId(null);
    returnScroll.current = null;
    window.scrollTo(0, 0);
    const href = tabUrl(next);
    if (window.location.pathname !== href) {
      window.history.pushState({}, "", href);
    }
  }, []);

  const openActivity = useCallback((id: string) => {
    const href = activityUrl(id);
    if (window.location.pathname !== href) {
      returnScroll.current = window.scrollY;
      window.history.pushState({ [IN_APP_ACTIVITY]: true }, "", href);
    }
    setActivityId(id);
    // Start the item page at its top, not at the list's scroll position.
    window.scrollTo(0, 0);
  }, []);

  const closeActivity = useCallback(() => {
    if (window.history.state?.[IN_APP_ACTIVITY]) {
      // popstate re-syncs tab/activity from the previous URL.
      window.history.back();
      return;
    }
    go("library");
  }, [go]);

  const value = useMemo(
    () => ({ tab, activityId, synced, go, openActivity, closeActivity }),
    [tab, activityId, synced, go, openActivity, closeActivity],
  );

  return <TabsContext.Provider value={value}>{children}</TabsContext.Provider>;
}

export function useTabs(): TabsContextValue {
  const ctx = useContext(TabsContext);
  if (!ctx) throw new Error("useTabs must be used within TabsProvider");
  return ctx;
}

/** Main UI: tabs stay mounted; activity detail overlays when open. */
export function PersistentTabs() {
  const { tab, activityId } = useTabs();

  // Tabs stay mounted under the item page so their search, filters and
  // scroll position are still there on the way back.
  return (
    <>
      {activityId && (
        <ActivityDetailView key={activityId} id={activityId} />
      )}
      <div className={activityId ? "hidden" : undefined}>
      <FadeShow show={tab === "home"}>
        <DashboardView />
      </FadeShow>
      <FadeShow show={tab === "library"}>
        <LibraryView />
      </FadeShow>
      <FadeShow show={tab === "next"}>
        <WhatNextView />
      </FadeShow>
      <FadeShow show={tab === "settings"}>
        <SettingsView />
      </FadeShow>
      </div>
    </>
  );
}
