"use client";

import { useMemo, useState } from "react";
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
import { useShumiStore } from "@/lib/store";
import {
  categoryLabel,
  formatMinutes,
  formatRelative,
  formatShortDate,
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

export function ActivityDetailView({ id }: { id: string }) {
  const { go } = useTabs();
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
          onClick={() => go("library")}
        >
          <ArrowLeft className="size-4" />
          Back
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="text-muted-foreground hover:text-destructive"
          onClick={() => {
            if (confirm(`Remove “${activity.title}” from shumi?`)) {
              deleteActivity(activity.id);
              toast.message("Removed");
              go("library");
            }
          }}
        >
          <Trash2 className="size-4" />
        </Button>
      </div>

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
          <h1 className="font-[family-name:var(--font-display)] text-3xl leading-tight tracking-tight sm:text-4xl">
            {activity.title}
          </h1>
          <p className="text-sm text-muted-foreground">
            {progressSummary(activity.progress)}
            {" · "}
            {formatMinutes(activity.totalMinutes)} logged
          </p>
        </div>
      </div>

      <LogTouchButton activity={activity} />

      <section className="space-y-2">
        <h2 className="text-sm font-medium text-muted-foreground">Status</h2>
        <div className="flex flex-wrap gap-1.5">
          {STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => changeStatus(s)}
              className={cn(
                "shumi-chip border px-3 py-1.5 text-xs",
                activity.status === s
                  ? "border-primary/30 bg-primary text-primary-foreground"
                  : "border-border/80 bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {statusLabel(s)}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          On hold parks an item. Dropped removes it from your active backlog.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-medium text-muted-foreground">Interest</h2>
        <div className="flex flex-wrap gap-1.5">
          {([1, 2, 3, 4, 5] as InterestLevel[]).map((n) => (
            <button
              key={n}
              type="button"
              title={INTEREST_LABELS[n]}
              onClick={() => {
                updateActivity(activity.id, { interest: n });
                toast.message(INTEREST_LABELS[n]);
              }}
              className={cn(
                "shumi-chip border px-3 py-1.5 text-xs",
                activity.interest === n
                  ? "border-primary/40 bg-primary/15 text-foreground"
                  : "border-border/80 bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {n}
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-medium text-muted-foreground">Priority</h2>
        <div className="flex flex-wrap gap-1.5">
          {([1, 2, 3, 4, 5] as InterestLevel[]).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => updateActivity(activity.id, { priority: n })}
              className={cn(
                "shumi-chip border px-3 py-1.5 text-xs",
                activity.priority === n
                  ? "border-primary/40 bg-primary/15 text-foreground"
                  : "border-border/80 bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {n}
            </button>
          ))}
        </div>
      </section>

      <dl className="shumi-panel grid grid-cols-2 gap-3 p-4 text-sm">
        <Meta label="Added" value={formatShortDate(activity.dateAdded)} />
        <Meta label="Started" value={formatShortDate(activity.dateStarted)} />
        <Meta
          label="Last touch"
          value={formatRelative(activity.lastActivityDate)}
        />
        <Meta
          label="Est. session"
          value={
            activity.estimatedSessionMinutes
              ? `~${activity.estimatedSessionMinutes}m`
              : "—"
          }
        />
      </dl>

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
        <h2 className="text-sm font-medium tracking-wide text-muted-foreground">
          Session history
        </h2>
        {sessions.length === 0 ? (
          <p className="text-sm text-muted-foreground">No logs yet.</p>
        ) : (
          <ul className="space-y-2">
            {sessions.map((s) => (
              <li
                key={s.id}
                className="rounded-xl border border-border/80 bg-card px-3 py-2.5 text-sm"
              >
                <div className="flex justify-between gap-2">
                  <span>{formatRelative(s.date)}</span>
                  <span className="text-muted-foreground">
                    {s.minutes ? `${s.minutes}m` : "touched"}
                    {s.enjoyment ? ` · interest ${s.enjoyment}` : ""}
                  </span>
                </div>
                {(s.note || s.progressSnapshot) && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {[s.progressSnapshot, s.note].filter(Boolean).join(" — ")}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {soft.dialog}
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5">{value}</dd>
    </div>
  );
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

  return (
    <div className="shumi-panel space-y-3 p-4">
      <div className="space-y-1.5">
        <Label>Title</Label>
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label>Cover URL</Label>
        <Input
          value={coverUrl}
          onChange={(e) => setCoverUrl(e.target.value)}

          placeholder="https://…"
        />
      </div>
      <div className="space-y-1.5">
        <Label>Description</Label>
        <Textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}

          rows={2}
        />
      </div>
      <div className="space-y-1.5">
        <Label>Notes</Label>
        <Textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}

          rows={2}
        />
      </div>
      <div className="space-y-1.5">
        <Label>Typical session (minutes)</Label>
        <Input
          inputMode="numeric"
          value={est}
          onChange={(e) => setEst(e.target.value)}
        />
      </div>

      {activity.progress.kind === "anime" && (
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>Episode</Label>
            <Input
              value={episode}
              onChange={(e) => setEpisode(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Total episodes</Label>
            <Input
              value={totalEps}
              onChange={(e) => setTotalEps(e.target.value)}
            />
          </div>
        </div>
      )}

      {activity.progress.kind === "game" && (
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>Hours</Label>
            <Input
              value={hours}
              onChange={(e) => setHours(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Location</Label>
            <Input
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
            estimatedSessionMinutes: est ? Number(est) : undefined,
          };
          if (activity.progress.kind === "anime") {
            patch.progress = {
              kind: "anime",
              currentEpisode: Number(episode) || 0,
              totalEpisodes: totalEps ? Number(totalEps) : undefined,
              season: activity.progress.season,
              notes: activity.progress.notes,
            };
          }
          if (activity.progress.kind === "game") {
            patch.progress = {
              kind: "game",
              hoursPlayed: Number(hours) || 0,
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
