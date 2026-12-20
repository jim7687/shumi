"use client";

import { LogTouchButton } from "@/components/log-touch";

import { Cover } from "./cover";
import { ActivityLink, TabLink } from "@/components/tabs";
import {
  categoryLabel,
  formatRelative,
  progressSummary,
  statusLabel,
} from "@/lib/format";
import { statusBadgeClass } from "@/lib/status-style";
import type { Activity } from "@/lib/types";
import { useShumiStore } from "@/lib/store";
import { cn } from "cn";
import { useLibraryFilters } from "@/lib/library-filters";
import type { Status } from "@/lib/types";

export function ActivityCard({
  activity,
  compact,
  hideStatus,
  showLog,
}: {
  activity: Activity;
  compact?: boolean;
  /** Hide the badge where every card has the same status (Home sections). */
  hideStatus?: boolean;
  /** Show a one-tap Log button on the card. */
  showLog?: boolean;
}) {
  const customCategories = useShumiStore((s) => s.settings.customCategories);

  return (
    <div className="flex w-full items-center gap-3 px-3 transition-colors hover:bg-muted/50">
      <ActivityLink
        id={activity.id}
        className={cn(
          "group flex min-w-0 flex-1 gap-3 py-3 text-left transition-transform active:scale-[0.99]",
          compact && "py-2",
        )}
      >
        <Cover
          src={activity.coverUrl}
          title={activity.title}
          category={activity.category}
          size={compact ? "sm" : "md"}
        />
        <div className="min-w-0 flex-1 space-y-1 self-center">
          <div className="flex items-start justify-between gap-3">
            <h3 className="line-clamp-2 text-base font-medium leading-snug">
              {activity.title}
            </h3>
            {!hideStatus && (
              <span
                className={cn(
                  "shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold",
                  statusBadgeClass(activity.status),
                )}
              >
                {statusLabel(activity.status)}
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            {categoryLabel(
              activity.category,
              activity.customCategoryLabel,
              customCategories,
            )}
            {", "}
            {progressSummary(activity.progress)}
          </p>
          {!compact && (
            <p className="text-sm text-muted-foreground">
              {activity.lastActivityDate
                ? `Touched ${formatRelative(activity.lastActivityDate)}`
                : "Not touched yet"}
            </p>
          )}
        </div>
      </ActivityLink>
      {showLog && <LogTouchButton activity={activity} compact />}
    </div>
  );
}

export function ActivityRail({
  title,
  activities,
  empty,
  limit,
  seeAllStatus,
  hideStatus,
  showLog,
}: {
  title: string;
  activities: Activity[];
  empty?: string;
  /** Show at most this many; the header still counts all of them. */
  limit?: number;
  /** Library status filter applied by the "See all" link. */
  seeAllStatus?: Status;
  hideStatus?: boolean;
  showLog?: boolean;
}) {
  const setStatus = useLibraryFilters((s) => s.setStatus);
  const setCategory = useLibraryFilters((s) => s.setCategory);
  const setQ = useLibraryFilters((s) => s.setQ);
  if (activities.length === 0 && !empty) return null;
  const shown = limit != null ? activities.slice(0, limit) : activities;
  const hidden = activities.length - shown.length;
  return (
    <section className="space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        {hidden > 0 && seeAllStatus ? (
          <TabLink
            tab="library"
            search={`?status=${seeAllStatus}`}
            onClick={() => {
              setStatus(seeAllStatus);
              setCategory("all");
              setQ("");
            }}
            // 44px tall tap area without changing the row's layout.
            className="-my-3 py-3 pl-3 text-sm font-medium text-primary-ink hover:underline"
          >
            See all {activities.length}
          </TabLink>
        ) : (
          <span className="text-sm text-muted-foreground">
            {activities.length}
          </span>
        )}
      </div>
      {activities.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ItemList>
          {shown.map((a) => (
            <li key={a.id}>
              <ActivityCard
                activity={a}
                hideStatus={hideStatus}
                showLog={showLog}
              />
            </li>
          ))}
        </ItemList>
      )}
    </section>
  );
}

/** Every list of items sits in one raised card, rows split by hairlines. */
export function ItemList({ children }: { children: React.ReactNode }) {
  return (
    <ul className="shumi-panel divide-y divide-border overflow-hidden">
      {children}
    </ul>
  );
}

/**
 * The one featured item on a screen (Home's suggestion, Pick's best fit):
 * a big cover, the title in the display face, why it was picked, and the
 * full Log button. Lightly tinted with the accent so it reads as the lead.
 */
export function FeaturedPick({
  activity,
  reason,
  titleId,
}: {
  activity: Activity;
  reason: string;
  titleId?: string;
}) {
  return (
    <div className="shumi-panel space-y-4 bg-[color-mix(in_oklab,var(--primary)_7%,var(--card))] p-4">
      <ActivityLink
        id={activity.id}
        className="group flex gap-4 text-left"
      >
        <Cover
          src={activity.coverUrl}
          title={activity.title}
          category={activity.category}
          size="lg"
        />
        <div className="min-w-0 flex-1 space-y-1.5 self-center">
          <p
            id={titleId}
            className="font-[family-name:var(--font-display)] text-2xl leading-tight group-hover:underline group-hover:underline-offset-4"
          >
            {activity.title}
          </p>
          <p className="text-sm text-muted-foreground">{reason}</p>
          <p className="text-sm text-muted-foreground">
            {progressSummary(activity.progress)}
          </p>
        </div>
      </ActivityLink>
      <LogTouchButton activity={activity} />
    </div>
  );
}
