"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useShumiStore } from "@/lib/store";
import { Cover } from "./cover";
import { toast } from "sonner";

/**
 * Gentle awareness when activating past the soft cap.
 * Never blocks — options: activate anyway, pause another, keep up next.
 */
export function SoftActivateDialog({
  open,
  activityId,
  onClose,
}: {
  open: boolean;
  activityId: string | null;
  onClose: () => void;
}) {
  const activities = useShumiStore((s) => s.activities);
  const setStatus = useShumiStore((s) => s.setStatus);
  const settings = useShumiStore((s) => s.settings);
  const [pickingPause, setPickingPause] = useState(false);

  const target = activities.find((a) => a.id === activityId);
  const actives = activities.filter((a) => a.status === "active");
  const cap = settings.softLimits.softActiveCap;

  if (!target) return null;

  function activateAnyway() {
    setStatus(target!.id, "active");
    toast.success("Activated — do what feels good");
    onClose();
  }

  function keepUpNext() {
    setStatus(target!.id, "up-next");
    toast.message("Kept in Up next");
    onClose();
  }

  function pauseAndActivate(pauseId: string) {
    setStatus(pauseId, "on-hold");
    setStatus(target!.id, "active");
    toast.success("Swapped gently — paused one, activated another");
    onClose();
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto border-white/10 bg-[oklch(0.16_0.025_210)] sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-[family-name:var(--font-display)] text-xl">
            Heads up — not a stop sign
          </DialogTitle>
          <DialogDescription className="text-white/55">
            You already have {actives.length} active
            {cap ? ` (soft comfort zone around ${cap})` : ""}. You can still
            start <span className="text-white/80">{target.title}</span> —
            this is just awareness.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
          <Cover
            src={target.coverUrl}
            title={target.title}
            category={target.category}
            size="sm"
          />
          <div>
            <p className="font-medium">{target.title}</p>
            <p className="text-xs text-white/45">Want to make room, or not?</p>
          </div>
        </div>

        {!pickingPause ? (
          <div className="flex flex-col gap-2">
            <Button
              className="bg-[oklch(0.72_0.12_185)] text-[oklch(0.16_0.03_210)]"
              onClick={activateAnyway}
            >
              Activate anyway
            </Button>
            <Button
              variant="secondary"
              className="bg-white/10"
              onClick={() => setPickingPause(true)}
            >
              Pause something else first
            </Button>
            <Button
              variant="outline"
              className="border-white/15"
              onClick={keepUpNext}
            >
              Keep in Up next
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-sm text-white/55">
              Pick one to put on hold (indefinitely is fine):
            </p>
            {actives.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => pauseAndActivate(a.id)}
                className="flex w-full items-center gap-3 rounded-xl border border-white/10 px-3 py-2 text-left hover:bg-white/5"
              >
                <Cover
                  src={a.coverUrl}
                  title={a.title}
                  category={a.category}
                  size="sm"
                />
                <span className="truncate text-sm">{a.title}</span>
              </button>
            ))}
            <Button
              variant="ghost"
              className="w-full"
              onClick={() => setPickingPause(false)}
            >
              Back
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function useSoftActivate() {
  const [pendingId, setPendingId] = useState<string | null>(null);
  const activeCount = useShumiStore((s) => s.activeCount);
  const settings = useShumiStore((s) => s.settings);
  const setStatus = useShumiStore((s) => s.setStatus);

  function requestActivate(id: string) {
    const cap = settings.softLimits.softActiveCap;
    if (settings.softLimits.warnOnNewWhileActive && activeCount() >= cap) {
      setPendingId(id);
      return;
    }
    setStatus(id, "active");
    toast.success("Marked active");
  }

  return {
    pendingId,
    setPendingId,
    requestActivate,
    dialog: (
      <SoftActivateDialog
        open={!!pendingId}
        activityId={pendingId}
        onClose={() => setPendingId(null)}
      />
    ),
  };
}
