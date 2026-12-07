"use client";

import { useEffect, useState } from "react";
import { Download, PlusSquare, Share } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  clearInstallSnooze,
  getInstallLaterUntil,
  installState,
  iosBrowser,
  onPwaChange,
  promptInstall,
  snoozeInstall,
  startPwa,
  type InstallState,
} from "@/lib/pwa";
import { useShumiStore } from "@/lib/store";

function useInstallState(): InstallState {
  const [state, setState] = useState<InstallState>("manual");
  useEffect(() => {
    startPwa();
    const sync = () => setState(installState());
    sync();
    return onPwaChange(sync);
  }, []);
  return state;
}

function IosSteps({ hasLibrary }: { hasLibrary: boolean }) {
  const safari = iosBrowser() === "safari";
  return (
    <ol className="list-decimal space-y-3 pl-5 text-sm text-white/65">
      {hasLibrary && (
        <li>
          <b className="text-white/90">Export a backup first.</b> On iPhone the
          installed app keeps its own storage and starts empty. Use More →
          Export JSON, then import after install.
        </li>
      )}
      <li>
        <b className="text-white/90">
          Tap Share{" "}
          <Share className="inline size-3.5 align-[-0.15em]" aria-label="Share" />
          .
        </b>{" "}
        {safari
          ? "It is in Safari’s toolbar: at the bottom on iPhone, at the top on iPad."
          : "It is in the address bar, or in the browser menu."}
      </li>
      <li>
        <b className="text-white/90">
          Choose “Add to Home Screen”{" "}
          <PlusSquare
            className="inline size-3.5 align-[-0.15em]"
            aria-label="Add"
          />
          , then Add.
        </b>{" "}
        {safari
          ? "You may need to scroll the list to find it."
          : "If it is missing, open this page in Safari."}
      </li>
      <li>
        <b className="text-white/90">Open shumi from the Home Screen.</b>{" "}
        {hasLibrary
          ? "Then open More → Import JSON and restore your backup."
          : "It opens full screen."}
      </li>
    </ol>
  );
}

export function InstallSheet({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const state = useInstallState();
  const activities = useShumiStore((s) => s.activities);
  const hasLibrary = activities.length > 0;
  const [linkNote, setLinkNote] = useState("");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto border-white/10 bg-[oklch(0.16_0.025_210)] sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-[family-name:var(--font-display)] text-xl">
            Install shumi
          </DialogTitle>
          <DialogDescription className="text-white/55">
            {state === "ios"
              ? "On iPhone and iPad, web apps are installed from the Share menu."
              : state === "embedded"
                ? "This is a browser inside another app. It cannot install apps."
                : "Use your browser’s install command if the automatic prompt is unavailable."}
          </DialogDescription>
        </DialogHeader>

        {state === "ios" && <IosSteps hasLibrary={hasLibrary} />}

        {state === "embedded" && (
          <div className="space-y-3 text-sm text-white/65">
            <p>
              Open this page in Safari or Chrome first. Look for “Open in
              browser” in the menu, or copy the link.
            </p>
            <Button
              variant="outline"
              className="border-white/15"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(
                    location.href.split("#")[0] ?? location.href,
                  );
                  setLinkNote("Link copied.");
                } catch {
                  setLinkNote(location.href.split("#")[0] ?? "");
                }
              }}
            >
              Copy link
            </Button>
            {linkNote && <p className="text-xs text-white/45">{linkNote}</p>}
          </div>
        )}

        {state !== "ios" && state !== "embedded" && (
          <p className="text-sm text-white/65">
            Look for “Install”, “Add to Dock”, or “Add to Home Screen” in the
            browser menu. Chrome, Edge, and Safari usually have one.
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Shared install action: native prompt when available, otherwise the howto sheet. */
export async function runInstall(
  openSheet: () => void,
): Promise<void> {
  if (installState() !== "prompt") {
    openSheet();
    return;
  }
  if (await promptInstall()) toast.success("shumi is installed.");
}

/** Home card: Install / Not now, Kakitori-style. */
export function InstallCard() {
  const state = useInstallState();
  const hydrated = useShumiStore((s) => s.hydrated);
  const onboardingDone = useShumiStore((s) => s.settings.onboardingCompleted);
  const activityCount = useShumiStore((s) => s.activities.length);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const sync = () => {
      const offered =
        state === "prompt" || state === "ios" || state === "embedded";
      const later = getInstallLaterUntil();
      setVisible(
        Boolean(hydrated && onboardingDone && activityCount > 0) &&
          offered &&
          Date.now() >= later,
      );
    };
    sync();
    return onPwaChange(sync);
  }, [state, hydrated, onboardingDone, activityCount]);

  if (!visible) {
    return <InstallSheet open={sheetOpen} onOpenChange={setSheetOpen} />;
  }

  return (
    <>
      <section className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3.5 gap-y-3 overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04] p-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/icon-192.png"
          alt=""
          width={44}
          height={44}
          className="size-11 rounded-full ring-1 ring-white/10"
        />
        <div className="min-w-0 space-y-0.5">
          <p className="font-medium leading-snug">Install shumi</p>
          <p className="text-[0.8125rem] leading-snug text-white/50">
            {state === "ios"
              ? "Opens from the Home Screen like any app. Safari will no longer clear local data after a week away."
              : "Opens from your home screen like any app, full screen."}
          </p>
        </div>
        <div className="col-span-2 flex gap-2">
          <Button
            className="flex-1 gap-1.5 bg-[oklch(0.72_0.12_185)] text-[oklch(0.16_0.03_210)]"
            onClick={() => void runInstall(() => setSheetOpen(true))}
          >
            <Download className="size-4" />
            Install
          </Button>
          <Button
            variant="ghost"
            className="flex-1 text-white/55"
            onClick={() => {
              snoozeInstall();
              setVisible(false);
            }}
          >
            Not now
          </Button>
        </div>
      </section>
      <InstallSheet open={sheetOpen} onOpenChange={setSheetOpen} />
    </>
  );
}

/** Settings row / section for install + update check. */
export function InstallSettings() {
  const state = useInstallState();
  const [sheetOpen, setSheetOpen] = useState(false);

  if (state === "installed") {
    return (
      <section className="space-y-2 rounded-2xl border border-white/8 bg-white/[0.03] p-4">
        <h2 className="font-medium">Installed</h2>
        <p className="text-sm text-white/50">
          shumi is running as an installed app on this device.
        </p>
      </section>
    );
  }

  return (
    <section className="space-y-3 rounded-2xl border border-white/8 bg-white/[0.03] p-4">
      <h2 className="font-medium">Install shumi</h2>
      <p className="text-sm text-white/50">
        Add it to your home screen for full-screen use
        {state === "ios" ? " and more reliable local storage on iPhone." : "."}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          className="gap-1.5 bg-[oklch(0.72_0.12_185)] text-[oklch(0.16_0.03_210)]"
          onClick={() => {
            clearInstallSnooze();
            void runInstall(() => setSheetOpen(true));
          }}
        >
          <Download className="size-4" />
          Install
        </Button>
      </div>
      <InstallSheet open={sheetOpen} onOpenChange={setSheetOpen} />
    </section>
  );
}
