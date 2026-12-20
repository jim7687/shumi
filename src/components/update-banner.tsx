"use client";

import { useEffect, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  applyUpdate,
  buildId,
  checkForUpdate,
  downloadProgress,
  onPwaChange,
  postponeUpdate,
  startPwa,
  updatedElsewhere,
  updatePhase,
  updatePostponed,
  type Progress,
  type UpdatePhase,
} from "@/lib/pwa";
import { cn } from "cn";

function ProgressBar({
  progress,
  indeterminate,
}: {
  progress: Progress | null;
  indeterminate?: boolean;
}) {
  const share = progress ? progress.done / progress.total : 0;
  const moving = indeterminate || !progress;
  return (
    <div className="flex min-h-5 items-center gap-2.5">
      <div
        className={cn("shumi-pbar flex-1", moving && "shumi-pbar-moving")}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={!moving ? Math.round(share * 100) : undefined}
        aria-label="Download"
      >
        <i style={!moving ? { transform: `scaleX(${share})` } : undefined} />
      </div>
      {!moving && (
        <span className="min-w-[2.5em] text-right text-xs tabular-nums text-foreground/45">
          {Math.round(share * 100)}%
        </span>
      )}
    </div>
  );
}

/** Floating update card: downloading bar → ready → restart. */
export function UpdateBanner() {
  const [phase, setPhase] = useState<UpdatePhase>("none");
  const [elsewhere, setElsewhere] = useState(false);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [postponed, setPostponed] = useState(false);

  useEffect(() => {
    startPwa();
    const sync = () => {
      setPhase(updatePhase());
      setElsewhere(updatedElsewhere());
      setProgress(downloadProgress());
      setPostponed(updatePostponed());
    };
    sync();
    return onPwaChange(sync);
  }, []);

  const shown = phase !== "none" && (phase === "applying" || !postponed);
  if (!shown) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4 md:bottom-6 md:left-56">
      <div
        className="pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-lg border border-border bg-popover p-3 shadow-lg shadow-black/5 shumi-fade-in"
        role="status"
        aria-live="polite"
      >
        <div className="mt-1 shrink-0 text-primary-ink" aria-hidden>
          {phase === "downloading" ? (
            <Download className="size-4" />
          ) : (
            <RefreshCw className="size-4" />
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          {phase === "downloading" && (
            <>
              <div>
                <p className="font-medium leading-snug">
                  Downloading a new version
                </p>
                <p className="text-xs text-foreground/45">
                  Keep going. Nothing changes until you restart.
                </p>
              </div>
              <ProgressBar progress={progress} indeterminate={!progress} />
            </>
          )}
          {phase === "applying" && (
            <>
              <div>
                <p className="font-medium leading-snug">Restarting</p>
                <p className="text-xs text-foreground/45">One moment.</p>
              </div>
              <ProgressBar progress={null} indeterminate />
            </>
          )}
          {phase === "ready" && (
            <>
              <div>
                <p className="font-medium leading-snug">
                  A new version of shumi is ready
                </p>
                <p className="text-xs text-foreground/45">
                  {elsewhere
                    ? "This tab is still on the old build. Restart to load the update. Your library stays on this device."
                    : "Restarting takes a moment. Your library stays on this device."}
                </p>
              </div>
              <div className="flex gap-2">
                <Button size="sm" onClick={() => applyUpdate()}>
                  Restart
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-foreground/55"
                  onClick={() => postponeUpdate()}
                >
                  Later
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/** `extra` sits beside the button; the status line always goes under both. */
export function CheckUpdateButton({ extra }: { extra?: React.ReactNode }) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const id = buildId();

  return (
    <div className="space-y-2">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          variant="outline"
          className="w-full sm:w-auto"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setStatus("Checking…");
            try {
              const result = await checkForUpdate();
              if (result === "unsupported") {
                setStatus("Updates apply on a production install.");
                toast.message(
                  "Updates apply when shumi is installed from a production build.",
                );
              } else if (result === "offline") {
                setStatus("You’re offline. Try again when you’re connected.");
                toast.error("Could not reach the server.");
              } else if (result === "found") {
                setStatus("A new version is downloading.");
                toast.message(
                  "A new version is downloading. You’ll be asked to restart when it’s ready.",
                );
              } else {
                setStatus("You’re on the latest version.");
                toast.message("You’re on the latest version.");
              }
            } finally {
              setBusy(false);
            }
          }}
        >
          Check for updates
        </Button>
        {extra}
      </div>
      <p className="text-xs text-muted-foreground">
        {status ?? (id !== "shumi-dev" ? `Build ${id}` : "Dev build")}
      </p>
    </div>
  );
}
