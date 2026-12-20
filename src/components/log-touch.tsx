"use client";

import { Children, useId, useState } from "react";
import { Check, Minus, Plus } from "lucide-react";
import { cn } from "cn";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useShumiStore } from "@/lib/store";
import type { Activity, InterestLevel } from "@/lib/types";
import { INTEREST_LABELS } from "@/lib/types";
import { parseNumberInput } from "@/lib/format";

/**
 * No timers. Just mark that you spent time — optional minutes & progress.
 */
export function LogTouchButton({
  activity,
  compact = false,
  className,
}: {
  activity: Activity;
  /** The small outlined "Log" used on list rows; otherwise the full button. */
  compact?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {compact ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className={cn("shrink-0", className)}
          aria-label={`Log time on ${activity.title}`}
          onClick={() => setOpen(true)}
        >
          <Check />
          Log
        </Button>
      ) : (
        <Button
          size="touch"
          className={cn("w-full", className)}
          onClick={() => setOpen(true)}
        >
          I spent time on this
        </Button>
      )}
      <LogTouchDialog activity={activity} open={open} onOpenChange={setOpen} />
    </>
  );
}

/** The quick-log dialog on its own, so cards can open it directly. */
export function LogTouchDialog({
  activity,
  open,
  onOpenChange,
}: {
  activity: Activity;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[90dvh] overflow-y-auto bg-popover sm:max-w-md"
        // Focus the one-tap button, not a text field: no phone keyboard
        // popping over the form, and keyboard users still land inside.
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          (e.currentTarget as HTMLElement | null)
            ?.querySelector<HTMLElement>("[data-autofocus]")
            ?.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle className="font-[family-name:var(--font-display)]">
            Log {activity.title}
          </DialogTitle>
          <DialogDescription>
            Everything is optional. No timer.
          </DialogDescription>
        </DialogHeader>
        <LogTouchForm activity={activity} onDone={() => onOpenChange(false)} />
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
  // Logging usually means "watched the next one", so suggest it.
  const [episode, setEpisode] = useState(() => {
    if (activity.progress.kind !== "anime") return "";
    const { currentEpisode, totalEpisodes } = activity.progress;
    const next = currentEpisode + 1;
    return String(totalEpisodes ? Math.min(next, totalEpisodes) : next);
  });
  const initialHours =
    activity.progress.kind === "game"
      ? String(activity.progress.hoursPlayed)
      : "";
  const [hours, setHours] = useState(initialHours);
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
    const mins = parseNumberInput(minutes, { integer: true, max: 24 * 60 });
    let progressPatch:
      | Parameters<typeof logSession>[0]["progressPatch"]
      | undefined;

    if (!minimal) {
      const ep = parseNumberInput(episode, { integer: true });
      if (activity.progress.kind === "anime" && ep != null) {
        progressPatch = {
          kind: "anime",
          currentEpisode: ep,
          totalEpisodes: activity.progress.totalEpisodes,
        };
      } else if (activity.progress.kind === "game") {
        progressPatch = {
          kind: "game",
          // Typed hours win; otherwise add this session's minutes once.
          hoursPlayed:
            hours.trim() !== initialHours && parseNumberInput(hours) != null
              ? parseNumberInput(hours)!
              : Math.round(
                  (activity.progress.hoursPlayed + (mins ? mins / 60 : 0)) *
                    10,
                ) / 10,
          location: location || undefined,
          percentComplete: activity.progress.percentComplete,
        };
      } else if (activity.progress.kind === "gunpla") {
        progressPatch = {
          kind: "gunpla",
          stage: gunplaStage as never,
          kitGrade: activity.progress.kitGrade,
        };
      } else if (
        activity.progress.kind === "custom" &&
        parseNumberInput(customCurrent) != null
      ) {
        progressPatch = {
          kind: "custom",
          current: parseNumberInput(customCurrent)!,
          total: activity.progress.total,
          label: activity.progress.label,
        };
      }
    }

    logSession({
      activityId: activity.id,
      minutes: mins,
      enjoyment: minimal ? undefined : enjoyment,
      wantToContinue: minimal ? undefined : continueNext,
      note: minimal ? undefined : note || undefined,
      progressPatch,
    });
    toast.success(minimal ? "Logged. Nice." : "Saved");
    onDone();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2">
        <Button data-autofocus onClick={() => save(true)}>
          Just mark that I showed up
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          Or add details below, then Save log.
        </p>
      </div>

      <Field label="Minutes">
        {(id) => (
          <Stepper
            id={id}
            value={minutes}
            onChange={setMinutes}
            step={5}
            inputMode="numeric"
            placeholder="e.g. 25"
          />
        )}
      </Field>

      {activity.progress.kind === "anime" && (
        <Field
          label={
            activity.progress.totalEpisodes
              ? `Episode (of ${activity.progress.totalEpisodes})`
              : "Episode"
          }
        >
          {(id) => (
            <Stepper
              id={id}
              value={episode}
              onChange={setEpisode}
              step={1}
              inputMode="numeric"
            />
          )}
        </Field>
      )}

      {activity.progress.kind === "game" && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Hours played">
            {(id) => (
              <Stepper
                id={id}
                value={hours}
                onChange={setHours}
                step={0.5}
                inputMode="decimal"
              />
            )}
          </Field>
          <Field label="Where / chapter">
            {(id) => (
              <Input
                id={id}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            )}
          </Field>
        </div>
      )}

      {activity.progress.kind === "gunpla" && (
        <ChoiceRow label="Build stage">
          {(
            ["boxed", "building", "painting", "detailing", "finished"] as const
          ).map((s) => (
            <Button
              key={s}
              type="button"
              size="sm"
              aria-pressed={gunplaStage === s}
              variant={gunplaStage === s ? "default" : "outline"}
              onClick={() => setGunplaStage(s)}
              className="capitalize"
            >
              {s}
            </Button>
          ))}
        </ChoiceRow>
      )}

      {activity.progress.kind === "custom" && (
        <Field label={activity.progress.label ?? "Progress"}>
          {(id) => (
            <Stepper
              id={id}
              value={customCurrent}
              onChange={setCustomCurrent}
              step={1}
              inputMode="numeric"
            />
          )}
        </Field>
      )}

      <ChoiceRow label="How was it?">
        {([1, 2, 3, 4, 5] as InterestLevel[]).map((n) => (
          <Button
            key={n}
            type="button"
            size="sm"
            aria-pressed={enjoyment === n}
            variant={enjoyment === n ? "default" : "outline"}
            onClick={() => setEnjoyment(enjoyment === n ? undefined : n)}
          >
            {INTEREST_LABELS[n]}
          </Button>
        ))}
      </ChoiceRow>

      <ChoiceRow label="Keep going next session?">
        <Button
          type="button"
          size="sm"
          aria-pressed={continueNext === true}
          variant={continueNext === true ? "default" : "outline"}
          onClick={() => setContinueNext(continueNext === true ? undefined : true)}
        >
          Yes
        </Button>
        <Button
          type="button"
          size="sm"
          aria-pressed={continueNext === false}
          variant={continueNext === false ? "default" : "outline"}
          onClick={() =>
            setContinueNext(continueNext === false ? undefined : false)
          }
        >
          Not sure
        </Button>
      </ChoiceRow>

      <Field label="Note">
        {(id) => (
          <Textarea
            id={id}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            placeholder="Anything you want to remember"
          />
        )}
      </Field>

      <Button variant="secondary" className="w-full" onClick={() => save(false)}>
        Save log
      </Button>
    </div>
  );
}

/** Label wired to its control for screen readers. */
function Field({
  label,
  children,
}: {
  label: string;
  children: (id: string) => React.ReactNode;
}) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children(id)}
    </div>
  );
}

function ChoiceRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="space-y-1.5">
      <p id={id} className="text-sm font-medium leading-none">
        {label}
      </p>
      {/* Equal columns, one per option, so a row never wraps unevenly. */}
      <div
        className="@container grid gap-1 [&>*]:w-full [&>*]:px-0.5 [&>*]:text-xs @[18rem]:[&>*]:text-sm"
        style={{
          gridTemplateColumns: `repeat(${Children.count(children)}, minmax(0, 1fr))`,
        }}
      >
        {children}
      </div>
    </div>
  );
}

/** Number input with − / + buttons, so common edits are one tap. */
function Stepper({
  id,
  value,
  onChange,
  step,
  inputMode,
  placeholder,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  step: number;
  inputMode: "numeric" | "decimal";
  placeholder?: string;
}) {
  function bump(delta: number) {
    const n = parseNumberInput(value) ?? 0;
    const next = Math.max(0, Math.round((n + delta) * 10) / 10);
    onChange(String(next));
  }
  return (
    <div className="flex items-center gap-1.5">
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={`Decrease by ${step}`}
        onClick={() => bump(-step)}
      >
        <Minus className="size-4" />
      </Button>
      <Input
        id={id}
        inputMode={inputMode}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="text-center"
      />
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={`Increase by ${step}`}
        onClick={() => bump(step)}
      >
        <Plus className="size-4" />
      </Button>
    </div>
  );
}
