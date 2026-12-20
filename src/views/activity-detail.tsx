"use client";

import { ItemList } from "@/components/activity-card";
import { useId, useMemo, useState } from "react";
import { ArrowLeft, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Cover } from "@/components/cover";
import { LogTouchButton } from "@/components/log-touch";
import { useSoftActivate } from "@/components/soft-activate";
import { useTabs } from "@/components/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { statusDotClass } from "@/lib/status-style";
import { useShumiStore } from "@/lib/store";
import {
  categoryLabel,
  formatMinutes,
  formatRelative,
  formatShortDate,
  parseNumberInput,
  progressSummary,
  statusLabel,
} from "@/lib/format";
import {
  INTEREST_LABELS,
  STATUSES,
  type Activity,
  type InterestLevel,
  type Status,
} from "@/lib/types";
import { cn } from "cn";

const STATUS_HINTS: Record<Status, string> = {
  active: "You’re on it now. Shows first on Home.",
  "up-next": "Queued to start soon.",
  "on-hold": "Parked for now; still counts as unfinished.",
  wishlist: "Something you might start someday.",
  completed: "Finished.",
  "let-go": "Dropped. Out of your backlog for good.",
};

export function ActivityDetailView({ id }: { id: string }) {
  const { go, closeActivity } = useTabs();
  const hydrated = useShumiStore((s) => s.hydrated);
  const activity = useShumiStore((s) => s.activities.find((a) => a.id === id));
  const allSessions = useShumiStore((s) => s.sessions);
  const sessions = useMemo(
    () => allSessions.filter((ses) => ses.activityId === id),
    [allSessions, id],
  );
  const customCategories = useShumiStore((s) => s.settings.customCategories);
  const updateActivity = useShumiStore((s) => s.updateActivity);
  const setStatus = useShumiStore((s) => s.setStatus);
  const deleteActivity = useShumiStore((s) => s.deleteActivity);
  const restoreActivity = useShumiStore((s) => s.restoreActivity);
  const soft = useSoftActivate();
  const [editing, setEditing] = useState(false);

  if (!activity) {
    if (!hydrated) {
      return <div className="h-64 animate-pulse bg-muted" />;
    }
    return (
      <div className="space-y-4 py-12 text-center">
        <p className="text-muted-foreground">This activity isn’t in your library.</p>
        <Button variant="outline" onClick={() => go("library")}>
          Back to library
        </Button>
      </div>
    );
  }

  function changeStatus(next: Status) {
    if (next === "active") {
      soft.requestActivate(activity!.id);
      return;
    }
    if (next === activity!.status) return;
    setStatus(activity!.id, next);
    toast.message(`Moved to ${statusLabel(next)}`);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          size="sm"
          className="gap-1 text-foreground/60"
          onClick={closeActivity}
        >
          <ArrowLeft className="size-4" />
          Back
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="text-muted-foreground hover:text-destructive"
          aria-label={`Delete ${activity.title}`}
          onClick={() => {
            // Undo instead of an "are you sure?": the delete is reversible
            // for as long as the toast is up.
            const removed = activity;
            const removedSessions = sessions;
            deleteActivity(removed.id);
            closeActivity();
            toast.message(`Removed ${removed.title}`, {
              duration: 8000,
              action: {
                label: "Undo",
                onClick: () => restoreActivity(removed, removedSessions),
              },
            });
          }}
        >
          <Trash2 className="size-4" />
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_18rem] md:items-start">
        <div className="space-y-6">
          <div className="flex gap-4 sm:gap-6">
            <Cover
              src={activity.coverUrl}
              title={activity.title}
              category={activity.category}
              size="hero"
            />
            <div className="min-w-0 flex-1 space-y-3 self-end pb-1">
              <p className="text-xs text-muted-foreground">
                {categoryLabel(
                  activity.category,
                  activity.customCategoryLabel,
                  customCategories,
                )}
              </p>
              <h1 className="font-[family-name:var(--font-display)] text-3xl leading-tight">
                {activity.title}
              </h1>
              <p className="text-sm text-muted-foreground">
                {progressSummary(activity.progress)}
              </p>
              {activity.totalMinutes > 0 && (
                <p className="text-sm text-muted-foreground">
                  {formatMinutes(activity.totalMinutes)} logged in shumi
                </p>
              )}
            </div>
          </div>

          <LogTouchButton activity={activity} />
        </div>

        <div className="shumi-panel space-y-5 p-4">
          <div className="space-y-1.5">
            <Label htmlFor="shumi-status">Status</Label>
            <Select
              value={activity.status}
              onValueChange={(v) => changeStatus(v as Status)}
            >
              <SelectTrigger id="shumi-status" className="h-10 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" align="start">
                {STATUSES.map((st) => (
                  <SelectItem key={st} value={st} className="min-h-10">
                    <span
                      className={cn(
                        "size-2 rounded-full",
                        statusDotClass(st),
                      )}
                      aria-hidden
                    />
                    {statusLabel(st)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              {STATUS_HINTS[activity.status]}
            </p>
          </div>

          <div className="space-y-1.5">
            <p id="shumi-interest" className="text-sm font-medium leading-none">
              How into it are you?
            </p>
            {/* Words, not stars: this is how much you care, not a review. */}
            <div
              role="radiogroup"
              aria-labelledby="shumi-interest"
              className="@container grid grid-cols-5 gap-1"
            >
              {([1, 2, 3, 4, 5] as InterestLevel[]).map((n) => {
                const selected = activity.interest === n;
                return (
                  <Button
                    key={n}
                    type="button"
                    size="sm"
                    role="radio"
                    aria-checked={selected}
                    variant={selected ? "default" : "outline"}
                    className="w-full px-0 text-xs @[18rem]:text-sm"
                    onClick={() => updateActivity(activity.id, { interest: n })}
                  >
                    {INTEREST_LABELS[n]}
                  </Button>
                );
              })}
            </div>
          </div>

          <p className="text-sm leading-relaxed text-muted-foreground">
            {timelineSentence(activity)}
          </p>
        </div>
      </div>

      {(activity.description || activity.notes) && !editing && (
        <div className="space-y-2 text-sm text-muted-foreground">
          {activity.description && <p>{activity.description}</p>}
          {activity.notes && <p>{activity.notes}</p>}
        </div>
      )}

      <div className="flex gap-2">
        <Button variant="outline" onClick={() => setEditing((v) => !v)}>
          {editing ? "Close editor" : "Edit details"}
        </Button>
      </div>

      {editing && (
        <EditForm
          activity={activity}
          onSave={(patch) => {
            updateActivity(activity.id, patch);
            setEditing(false);
            toast.success("Updated");
          }}
        />
      )}

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-foreground">
          Session history
        </h2>
        {sessions.length === 0 ? (
          <p className="text-sm text-muted-foreground">No logs yet.</p>
        ) : (
          <ItemList>
            {sessions.map((s, i) => {
              // Only mention progress where it moved since the session before.
              const older = sessions[i + 1];
              const progress =
                s.progressSnapshot &&
                s.progressSnapshot !== older?.progressSnapshot
                  ? s.progressSnapshot
                  : null;
              const detail = [progress, s.note].filter(Boolean).join(". ");
              return (
                <li key={s.id} className="px-3 py-2.5 text-sm">
                  <div className="flex justify-between gap-2">
                    <span>{formatRelative(s.date)}</span>
                    <span className="text-muted-foreground">
                      {s.minutes ? formatMinutes(s.minutes) : "Showed up"}
                      {s.enjoyment ? `, felt ${s.enjoyment}/5` : ""}
                    </span>
                  </div>
                  {detail && (
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {detail}
                    </p>
                  )}
                </li>
              );
            })}
          </ItemList>
        )}
      </section>

      {soft.dialog}
    </div>
  );
}

/** The item's dates and pace as one plain sentence instead of a form grid. */
function timelineSentence(activity: Activity): string {
  const parts = [
    activity.dateStarted
      ? `Added ${formatShortDate(activity.dateAdded)}, started ${formatShortDate(activity.dateStarted)}.`
      : `Added ${formatShortDate(activity.dateAdded)}.`,
    activity.lastActivityDate
      ? `Last touched ${formatRelative(activity.lastActivityDate)}.`
      : "Not touched yet.",
  ];
  if (activity.estimatedSessionMinutes) {
    parts.push(`Sessions run about ${formatMinutes(activity.estimatedSessionMinutes)}.`);
  }
  return parts.join(" ");
}

function EditForm({
  activity,
  onSave,
}: {
  activity: Activity;
  onSave: (patch: Partial<Activity>) => void;
}) {
  const [title, setTitle] = useState(activity.title);
  const [description, setDescription] = useState(activity.description ?? "");
  const [notes, setNotes] = useState(activity.notes ?? "");
  const [coverUrl, setCoverUrl] = useState(activity.coverUrl ?? "");
  const [est, setEst] = useState(
    activity.estimatedSessionMinutes?.toString() ?? "",
  );
  const [episode, setEpisode] = useState(
    activity.progress.kind === "anime"
      ? String(activity.progress.currentEpisode)
      : "",
  );
  const [totalEps, setTotalEps] = useState(
    activity.progress.kind === "anime"
      ? String(activity.progress.totalEpisodes ?? "")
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
  const [priority, setPriority] = useState<InterestLevel>(activity.priority);
  const uid = useId();
  const fid = (name: string) => `${uid}-${name}`;

  return (
    <div className="shumi-panel space-y-3 p-4">
      <div className="space-y-1.5">
        <Label htmlFor={fid("title")}>Title</Label>
        <Input
          id={fid("title")}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={fid("cover")}>Cover URL</Label>
        <Input
          id={fid("cover")}
          value={coverUrl}
          onChange={(e) => setCoverUrl(e.target.value)}
          placeholder="https://…"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={fid("description")}>Description</Label>
        <Textarea
          id={fid("description")}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={fid("notes")}>Notes</Label>
        <Textarea
          id={fid("notes")}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={fid("est")}>Typical session (minutes)</Label>
        <Input
          inputMode="numeric"
          id={fid("est")}
          value={est}
          onChange={(e) => setEst(e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <p id={fid("priority")} className="text-sm font-medium leading-none">
          Priority
        </p>
        <div
          role="radiogroup"
          aria-labelledby={fid("priority")}
          className="@container grid grid-cols-5 gap-1"
        >
          {([1, 2, 3, 4, 5] as InterestLevel[]).map((n) => (
            <Button
              key={n}
              type="button"
              size="sm"
              role="radio"
              aria-checked={priority === n}
              variant={priority === n ? "default" : "outline"}
              className="w-full px-0 text-xs @[18rem]:text-sm"
              onClick={() => setPriority(n)}
            >
              {INTEREST_LABELS[n]}
            </Button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          How soon you want to get to this. Pick ranks higher priority first.
        </p>
      </div>

      {activity.progress.kind === "anime" && (
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor={fid("episode")}>Episode</Label>
            <Input
              inputMode="numeric"
              id={fid("episode")}
              value={episode}
              onChange={(e) => setEpisode(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={fid("total")}>Total episodes</Label>
            <Input
              inputMode="numeric"
              id={fid("total")}
              value={totalEps}
              onChange={(e) => setTotalEps(e.target.value)}
            />
          </div>
        </div>
      )}

      {activity.progress.kind === "game" && (
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor={fid("hours")}>Hours</Label>
            <Input
              inputMode="decimal"
              id={fid("hours")}
              value={hours}
              onChange={(e) => setHours(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={fid("location")}>Location</Label>
            <Input
              id={fid("location")}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>
        </div>
      )}

      <Button
        className="w-full"
        onClick={() => {
          const patch: Partial<Activity> = {
            title: title.trim() || activity.title,
            description: description || undefined,
            notes: notes || undefined,
            coverUrl: coverUrl || undefined,
            priority,
            estimatedSessionMinutes: parseNumberInput(est, {
              integer: true,
              max: 24 * 60,
            }),
          };
          if (activity.progress.kind === "anime") {
            patch.progress = {
              kind: "anime",
              currentEpisode:
                parseNumberInput(episode, { integer: true }) ??
                activity.progress.currentEpisode,
              totalEpisodes: parseNumberInput(totalEps, { integer: true }),
              season: activity.progress.season,
              notes: activity.progress.notes,
            };
          }
          if (activity.progress.kind === "game") {
            patch.progress = {
              kind: "game",
              hoursPlayed:
                parseNumberInput(hours) ?? activity.progress.hoursPlayed,
              location: location || undefined,
              percentComplete: activity.progress.percentComplete,
              notes: activity.progress.notes,
            };
          }
          onSave(patch);
        }}
      >
        Save changes
      </Button>
    </div>
  );
}
