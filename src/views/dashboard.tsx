"use client";

import { PageHeader } from "@/components/page-header";
import { ActivityRail, FeaturedPick, ItemList } from "@/components/activity-card";
import { QuickAddButton } from "@/components/quick-add";
import { InstallCard } from "@/components/install-prompt";
import { ActivityLink, TabLink } from "@/components/tabs";
import { useShumiStore } from "@/lib/store";
import { suggestWhatNext } from "@/lib/recommend";
import { formatRelative } from "@/lib/format";
import { useNow } from "@/lib/use-now";
import { Button } from "@/components/ui/button";
import { DatabaseBackup } from "lucide-react";
import { backupIsDue, downloadBackup } from "@/lib/backup";
import type { Activity, SessionLog } from "@/lib/types";

export function DashboardView() {
  const activities = useShumiStore((s) => s.activities);
  const sessions = useShumiStore((s) => s.sessions);
  const now = useNow();

  const active = activities.filter((a) => a.status === "active");
  const onHold = activities.filter((a) => a.status === "on-hold");
  const upNext = activities.filter((a) => a.status === "up-next");
  const wishlist = activities.filter((a) => a.status === "wishlist");
  const completed = activities
    .filter((a) => a.status === "completed")
    .sort((a, b) => completedAt(b).localeCompare(completedAt(a)));
  const settings = useShumiStore((s) => s.settings);
  const updateSettings = useShumiStore((s) => s.updateSettings);
  const showBackupNudge = now ? backupIsDue(activities, settings, now) : false;
  // Active now and Up next are both on screen around the suggestion, so it
  // only appears when it points at something they don't already show.
  const suggestion = now
    ? suggestWhatNext(activities, "medium", 5, now, sessions).find(
        (s) =>
          s.activity.status !== "active" && s.activity.status !== "up-next",
      )
    : undefined;
  const recent = recentByActivity(sessions, activities, 4);

  return (
    <div className="space-y-8">
      <PageHeader
        title={
          activities.length === 0
            ? "Welcome to shumi"
            : active.length === 0
              ? "Nothing on the go"
              : `${active.length} on the go`
        }
        subtitle={
          activities.length === 0
            ? "Nothing in your library yet."
            : [
                upNext.length ? `${upNext.length} up next` : null,
                onHold.length ? `${onHold.length} on hold` : null,
              ]
                .filter(Boolean)
                .join(", ")
        }
        action={<QuickAddButton listenForRequests />}
      />

      {showBackupNudge && (
        <section className="shumi-panel grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-3 p-4 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
          <DatabaseBackup className="size-5 shrink-0 text-primary-ink" />
          <div className="min-w-0">
            <p className="text-sm font-medium">Back up your library</p>
            <p className="text-sm text-muted-foreground">
              {settings.lastBackupAt
                ? `Last backup ${formatRelative(settings.lastBackupAt)}.`
                : "It only lives in this browser so far."}
            </p>
          </div>
          <div className="col-span-2 flex gap-2 pl-8 sm:col-span-1 sm:pl-0">
            <Button size="sm" onClick={downloadBackup}>
              Export
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() =>
                updateSettings({
                  backupSnoozedUntil: new Date(
                    Date.now() + 7 * 24 * 60 * 60 * 1000,
                  ).toISOString(),
                })
              }
            >
              Later
            </Button>
          </div>
        </section>
      )}

      {activities.length === 0 && (
        <section className="space-y-1">
          <h2 className="text-base font-semibold">Your library is empty</h2>
          <p className="text-sm text-muted-foreground">
            Anything you add starts on the wishlist until you set it active.
          </p>
        </section>
      )}

      {activities.length > 0 && (
        <ActivityRail
          title="Active now"
          activities={active}
          empty="Nothing active. Pick something from Up next or Wishlist."
          hideStatus
          showLog
        />
      )}

      {suggestion && (
        <section className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-base font-semibold text-foreground">
              {suggestion.activity.status === "on-hold"
                ? "Maybe pick this back up"
                : suggestion.activity.status === "wishlist"
                  ? "Maybe start this"
                  : "Suggested next"}
            </h2>
            <TabLink
              tab="next"
              className="-my-3 py-3 pl-3 text-sm font-medium text-primary-ink hover:underline"
            >
              More options
            </TabLink>
          </div>
          <FeaturedPick
            activity={suggestion.activity}
            reason={homeReason(suggestion.activity, suggestion.reason)}
          />
        </section>
      )}

      <div className="space-y-8">
        <ActivityRail title="Up next" activities={upNext} hideStatus />
        <InstallCard />
        <ActivityRail
          title="On hold"
          activities={onHold}
          limit={4}
          seeAllStatus="on-hold"
          hideStatus
        />
        <ActivityRail
          title="Wishlist"
          activities={wishlist}
          limit={4}
          seeAllStatus="wishlist"
          hideStatus
        />
        {completed.length > 0 && (
          <ActivityRail
            title="Recently completed"
            activities={completed}
            limit={4}
            seeAllStatus="completed"
            hideStatus
          />
        )}

        {activities.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-base font-semibold text-foreground">
              Recent touches
            </h2>
            {recent.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                When you spend time on something, it shows up here.
              </p>
            ) : (
              <ItemList>
                {recent.map(({ activity: act, count, minutes, lastDate }) => (
                  <li key={act.id}>
                    <ActivityLink
                      id={act.id}
                      className="flex min-h-12 w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-sm transition-colors hover:bg-muted/50"
                    >
                      <span className="truncate">{act.title}</span>
                      <span className="shrink-0 text-sm text-muted-foreground">
                        {count > 1
                          ? `${count} sessions`
                          : minutes
                            ? `${minutes}m`
                            : "1 session"}
                        {", "}
                        {formatRelative(lastDate)}
                      </span>
                    </ActivityLink>
                  </li>
                ))}
              </ItemList>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

/**
 * Most recently touched items, one row each, with how many of the recent
 * sessions were on it (so the same title doesn't repeat row after row).
 */
function recentByActivity(
  sessions: SessionLog[],
  activities: Activity[],
  limit: number,
) {
  const rows = new Map<
    string,
    { activity: Activity; count: number; minutes: number; lastDate: string }
  >();
  for (const s of sessions.slice(0, 30)) {
    const row = rows.get(s.activityId);
    if (row) {
      row.count += 1;
      row.minutes += s.minutes ?? 0;
      continue;
    }
    if (rows.size >= limit) continue;
    const activity = activities.find((a) => a.id === s.activityId);
    if (!activity) continue;
    rows.set(s.activityId, {
      activity,
      count: 1,
      minutes: s.minutes ?? 0,
      lastDate: s.date,
    });
  }
  return [...rows.values()];
}

/**
 * Pick's time-fit reasons ("Fits the time you selected") assume a chosen time,
 * which Home doesn't ask for; say what's true about the item instead.
 */
function homeReason(activity: Activity, reason: string): string {
  if (!/time you selected|your time|time to spare/.test(reason)) return reason;
  if (activity.status === "on-hold") {
    return activity.lastActivityDate
      ? `On hold, last touched ${formatRelative(activity.lastActivityDate)}.`
      : "On hold.";
  }
  if (activity.status === "wishlist") return "From your wishlist.";
  return reason;
}

/** Completion time; older items without one fall back to last touch / added. */
function completedAt(a: Activity): string {
  return a.dateCompleted ?? a.lastActivityDate ?? a.dateAdded;
}
