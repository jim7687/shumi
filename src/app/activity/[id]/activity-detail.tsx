"use client";

import { use, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Cover } from "@/components/cover";
import { LogTouchButton } from "@/components/log-touch";
import { useSoftActivate } from "@/components/soft-activate";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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

export function ActivityDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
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
      return <div className="h-64 animate-pulse rounded-2xl bg-white/5" />;
    }
    return (
      <div className="space-y-4 py-12 text-center">
        <p className="text-white/50">This activity isn’t in your library.</p>
        <Button
          variant="outline"
          className="border-white/15"
          onClick={() => router.replace("/library")}
        >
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
          className="gap-1 text-white/60"
          onClick={() => router.back()}
        >
          <ArrowLeft className="size-4" />
          Back
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="text-white/40 hover:text-red-300"
          onClick={() => {
            if (confirm(`Remove “${activity.title}” from shumi?`)) {
              deleteActivity(activity.id);
              toast.message("Removed");
              router.push("/library");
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
          <Badge className="border-0 bg-white/10 font-normal text-white/70">
            {categoryLabel(
              activity.category,
              activity.customCategoryLabel,
              customCategories,
            )}
          </Badge>
          <h1 className="font-[family-name:var(--font-display)] text-3xl leading-tight tracking-tight sm:text-4xl">
            {activity.title}
          </h1>
          <p className="text-sm text-white/50">
            {progressSummary(activity.progress)}
            {" · "}
            {formatMinutes(activity.totalMinutes)} logged
          </p>
        </div>
      </div>

      <LogTouchButton activity={activity} />

      <section className="space-y-2">
        <h2 className="text-sm text-white/45">Status</h2>
        <div className="flex flex-wrap gap-1.5">
          {STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => changeStatus(s)}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs transition",
                activity.status === s
                  ? "bg-[oklch(0.72_0.12_185)] text-[oklch(0.16_0.03_210)]"
                  : "bg-white/5 text-white/60 ring-1 ring-white/10",
              )}
            >
              {statusLabel(s)}
            </button>
          ))}
        </div>
        <p className="text-xs text-white/35">
          On hold parks an item. Let go removes it from your active backlog.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm text-white/45">Interest right now</h2>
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
                "rounded-full px-3 py-1.5 text-xs transition",
                activity.interest === n
                  ? "bg-[oklch(0.78_0.1_70)] text-[oklch(0.2_0.03_60)]"
                  : "bg-white/5 text-white/60 ring-1 ring-white/10",
              )}
            >
              {n}
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm text-white/45">Priority</h2>
        <div className="flex flex-wrap gap-1.5">
          {([1, 2, 3, 4, 5] as InterestLevel[]).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => updateActivity(activity.id, { priority: n })}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs transition",
                activity.priority === n
                  ? "bg-white/20 text-white"
                  : "bg-white/5 text-white/60 ring-1 ring-white/10",
              )}
            >
              {n}
            </button>
          ))}
        </div>
      </section>

      <dl className="grid grid-cols-2 gap-3 rounded-2xl border border-white/8 bg-white/[0.03] p-4 text-sm">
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
        <div className="space-y-2 text-sm text-white/65">
          {activity.description && <p>{activity.description}</p>}
          {activity.notes && <p className="text-white/45">{activity.notes}</p>}
        </div>
      )}

      <div className="flex gap-2">
        <Button
          variant="outline"
          className="border-white/15"
          onClick={() => setEditing((v) => !v)}
        >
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
        <h2 className="text-sm font-medium tracking-wide text-white/55 uppercase">
          Session history
        </h2>
        {sessions.length === 0 ? (
          <p className="text-sm text-white/40">No logs yet.</p>
        ) : (
          <ul className="space-y-2">
            {sessions.map((s) => (
              <li
                key={s.id}
                className="rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2.5 text-sm"
              >
                <div className="flex justify-between gap-2">
                  <span>{formatRelative(s.date)}</span>
                  <span className="text-white/40">
                    {s.minutes ? `${s.minutes}m` : "touched"}
                    {s.enjoyment ? ` · ♥ ${s.enjoyment}` : ""}
                  </span>
                </div>
                {(s.note || s.progressSnapshot) && (
                  <p className="mt-1 text-xs text-white/45">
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
      <dt className="text-[11px] text-white/40 uppercase">{label}</dt>
      <dd className="mt-0.5 text-white/85">{value}</dd>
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
    <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div className="space-y-1.5">
        <Label>Title</Label>
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="border-white/10 bg-white/5"
        />
      </div>
      <div className="space-y-1.5">
        <Label>Cover URL</Label>
        <Input
          value={coverUrl}
          onChange={(e) => setCoverUrl(e.target.value)}
          className="border-white/10 bg-white/5"
          placeholder="https://…"
        />
      </div>
      <div className="space-y-1.5">
        <Label>Description</Label>
        <Textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="border-white/10 bg-white/5"
          rows={2}
        />
      </div>
      <div className="space-y-1.5">
        <Label>Notes</Label>
        <Textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="border-white/10 bg-white/5"
          rows={2}
        />
      </div>
      <div className="space-y-1.5">
        <Label>Typical session (minutes)</Label>
        <Input
          inputMode="numeric"
          value={est}
          onChange={(e) => setEst(e.target.value)}
          className="border-white/10 bg-white/5"
        />
      </div>

      {activity.progress.kind === "anime" && (
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>Episode</Label>
            <Input
              value={episode}
              onChange={(e) => setEpisode(e.target.value)}
              className="border-white/10 bg-white/5"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Total episodes</Label>
            <Input
              value={totalEps}
              onChange={(e) => setTotalEps(e.target.value)}
              className="border-white/10 bg-white/5"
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
              className="border-white/10 bg-white/5"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Location</Label>
            <Input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="border-white/10 bg-white/5"
            />
          </div>
        </div>
      )}

      <Button
        className="w-full bg-[oklch(0.72_0.12_185)] text-[oklch(0.16_0.03_210)]"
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
