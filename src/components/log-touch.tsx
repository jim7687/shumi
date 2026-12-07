"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useShumiStore } from "@/lib/store";
import type { Activity, InterestLevel } from "@/lib/types";
import { INTEREST_LABELS } from "@/lib/types";

/**
 * No timers. Just mark that you spent time — optional minutes & progress.
 */
export function LogTouchButton({ activity }: { activity: Activity }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="w-full bg-[oklch(0.72_0.12_185)] text-[oklch(0.16_0.03_210)] hover:bg-[oklch(0.78_0.11_185)]">
          I spent time on this
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto border-white/10 bg-[oklch(0.16_0.025_210)] sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-[family-name:var(--font-display)]">
            Quick log
          </DialogTitle>
          <DialogDescription>
            Everything optional. Tap save whenever — no timer, no homework.
          </DialogDescription>
        </DialogHeader>
        <LogTouchForm activity={activity} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function LogTouchForm({
  activity,
  onDone,
}: {
  activity: Activity;
  onDone: () => void;
}) {
  const logSession = useShumiStore((s) => s.logSession);
  const [minutes, setMinutes] = useState(
    activity.estimatedSessionMinutes?.toString() ?? "",
  );
  const [enjoyment, setEnjoyment] = useState<InterestLevel | undefined>();
  const [note, setNote] = useState("");
  const [continueNext, setContinueNext] = useState<boolean | undefined>();

  // Progress fields
  const [episode, setEpisode] = useState(
    activity.progress.kind === "anime"
      ? String(activity.progress.currentEpisode)
      : "",
  );
  const [hours, setHours] = useState(
    activity.progress.kind === "game"
      ? String(activity.progress.hoursPlayed)
      : "",
  );
  const [location, setLocation] = useState(
    activity.progress.kind === "game" ? activity.progress.location ?? "" : "",
  );
  const [gunplaStage, setGunplaStage] = useState(
    activity.progress.kind === "gunpla" ? activity.progress.stage : "building",
  );
  const [customCurrent, setCustomCurrent] = useState(
    activity.progress.kind === "custom"
      ? String(activity.progress.current ?? 0)
      : "",
  );

  function save(minimal = false) {
    const mins = minutes ? Number(minutes) : undefined;
    let progressPatch:
      | Parameters<typeof logSession>[0]["progressPatch"]
      | undefined;

    if (!minimal) {
      if (activity.progress.kind === "anime" && episode !== "") {
        progressPatch = {
          kind: "anime",
          currentEpisode: Number(episode) || 0,
          totalEpisodes: activity.progress.totalEpisodes,
        };
      } else if (activity.progress.kind === "game") {
        progressPatch = {
          kind: "game",
          hoursPlayed:
            hours !== ""
              ? Number(hours)
              : activity.progress.hoursPlayed + (mins ? mins / 60 : 0),
          location: location || undefined,
          percentComplete: activity.progress.percentComplete,
        };
      } else if (activity.progress.kind === "gunpla") {
        progressPatch = {
          kind: "gunpla",
          stage: gunplaStage as never,
          kitGrade: activity.progress.kitGrade,
        };
      } else if (activity.progress.kind === "custom" && customCurrent !== "") {
        progressPatch = {
          kind: "custom",
          current: Number(customCurrent) || 0,
          total: activity.progress.total,
          label: activity.progress.label,
        };
      }
    }

    logSession({
      activityId: activity.id,
      minutes: Number.isFinite(mins) ? mins : undefined,
      enjoyment: minimal ? undefined : enjoyment,
      wantToContinue: minimal ? undefined : continueNext,
      note: minimal ? undefined : note || undefined,
      progressPatch,
    });
    toast.success(minimal ? "Logged — nice" : "Saved");
    onDone();
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label>Minutes (optional)</Label>
        <Input
          inputMode="numeric"
          value={minutes}
          onChange={(e) => setMinutes(e.target.value)}
          placeholder="e.g. 25"
          className="border-white/10 bg-white/5"
        />
      </div>

      {activity.progress.kind === "anime" && (
        <div className="space-y-1.5">
          <Label>Current episode</Label>
          <Input
            inputMode="numeric"
            value={episode}
            onChange={(e) => setEpisode(e.target.value)}
            className="border-white/10 bg-white/5"
          />
        </div>
      )}

      {activity.progress.kind === "game" && (
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>Hours played</Label>
            <Input
              inputMode="decimal"
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              className="border-white/10 bg-white/5"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Where / chapter</Label>
            <Input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="border-white/10 bg-white/5"
            />
          </div>
        </div>
      )}

      {activity.progress.kind === "gunpla" && (
        <div className="space-y-1.5">
          <Label>Build stage</Label>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                "boxed",
                "building",
                "painting",
                "detailing",
                "finished",
              ] as const
            ).map((s) => (
              <Button
                key={s}
                type="button"
                size="xs"
                variant={gunplaStage === s ? "default" : "outline"}
                className={
                  gunplaStage === s
                    ? "bg-[oklch(0.72_0.12_185)] text-[oklch(0.16_0.03_210)]"
                    : "border-white/15"
                }
                onClick={() => setGunplaStage(s)}
              >
                {s}
              </Button>
            ))}
          </div>
        </div>
      )}

      {activity.progress.kind === "custom" && (
        <div className="space-y-1.5">
          <Label>{activity.progress.label ?? "Progress"}</Label>
          <Input
            inputMode="numeric"
            value={customCurrent}
            onChange={(e) => setCustomCurrent(e.target.value)}
            className="border-white/10 bg-white/5"
          />
        </div>
      )}

      <div className="space-y-1.5">
        <Label>How was it? (optional)</Label>
        <div className="flex flex-wrap gap-1.5">
          {([1, 2, 3, 4, 5] as InterestLevel[]).map((n) => (
            <Button
              key={n}
              type="button"
              size="xs"
              variant={enjoyment === n ? "default" : "outline"}
              className={
                enjoyment === n
                  ? "bg-[oklch(0.78_0.1_70)] text-[oklch(0.2_0.03_60)]"
                  : "border-white/15"
              }
              onClick={() => setEnjoyment(n)}
              title={INTEREST_LABELS[n]}
            >
              {n}
            </Button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>Continue next time?</Label>
        <div className="flex gap-2">
          <Button
            type="button"
            size="sm"
            variant={continueNext === true ? "default" : "outline"}
            className={
              continueNext === true
                ? "bg-white/20"
                : "border-white/15"
            }
            onClick={() => setContinueNext(true)}
          >
            Yes
          </Button>
          <Button
            type="button"
            size="sm"
            variant={continueNext === false ? "default" : "outline"}
            className={
              continueNext === false
                ? "bg-white/20"
                : "border-white/15"
            }
            onClick={() => setContinueNext(false)}
          >
            Not sure
          </Button>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>Note</Label>
        <Textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          placeholder="Anything you want to remember"
          className="border-white/10 bg-white/5"
        />
      </div>

      <div className="flex flex-col gap-2">
        <Button
          className="bg-[oklch(0.72_0.12_185)] text-[oklch(0.16_0.03_210)]"
          onClick={() => save(false)}
        >
          Save log
        </Button>
        <Button variant="ghost" onClick={() => save(true)}>
          Just mark that I showed up
        </Button>
      </div>
    </div>
  );
}
