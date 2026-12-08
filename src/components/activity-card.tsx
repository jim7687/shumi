"use client";

import { Cover } from "./cover";
import { useTabs } from "@/components/tabs";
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

export function ActivityCard({
  activity,
  compact,
}: {
  activity: Activity;
  compact?: boolean;
}) {
  const customCategories = useShumiStore((s) => s.settings.customCategories);
  const { openActivity } = useTabs();

  return (
    <button
      type="button"
      onClick={() => openActivity(activity.id)}
      className={cn(
        "group flex w-full gap-3 rounded-xl border border-border/80 bg-card p-3 text-left transition hover:border-border hover:bg-accent/40 active:scale-[0.995]",
        compact && "p-2.5",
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
          <h3 className="truncate font-medium leading-snug">{activity.title}</h3>
          <span
            className={cn(
              "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold tracking-wide",
              statusBadgeClass(activity.status),
            )}
          >
            {statusLabel(activity.status)}
          </span>
        </div>
        <p className="text-xs text-muted-foreground">
          {categoryLabel(
            activity.category,
            activity.customCategoryLabel,
            customCategories,
          )}
          {" · "}
          {progressSummary(activity.progress)}
        </p>
        {!compact && (
          <p className="text-xs text-muted-foreground/85">
            Last touch {formatRelative(activity.lastActivityDate)}
            {" · "}
            Interest {activity.interest}/5
          </p>
        )}
      </div>
    </button>
  );
}

export function ActivityRail({
  title,
  activities,
  empty,
}: {
  title: string;
  activities: Activity[];
  empty?: string;
}) {
  if (activities.length === 0 && !empty) return null;
  return (
    <section className="space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-medium tracking-wide text-muted-foreground">
          {title}
        </h2>
        <span className="text-xs text-muted-foreground">{activities.length}</span>
      </div>
      {activities.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-6 text-sm text-muted-foreground">
          {empty}
        </p>
      ) : (
        <div className="space-y-2">
          {activities.map((a) => (
            <ActivityCard key={a.id} activity={a} />
          ))}
        </div>
      )}
    </section>
  );
}
