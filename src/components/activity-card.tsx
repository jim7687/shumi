"use client";

import { Cover } from "./cover";
import { useTabs } from "@/components/tabs";
import {
  categoryLabel,
  formatRelative,
  progressSummary,
  statusLabel,
} from "@/lib/format";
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
        "group flex w-full gap-3 border-b border-border py-3 text-left transition last:border-b-0 hover:bg-muted/50",
        compact && "py-2.5",
      )}
    >
      <Cover
        src={activity.coverUrl}
        title={activity.title}
        category={activity.category}
        size={compact ? "sm" : "md"}
      />
      <div className="min-w-0 flex-1 space-y-1 self-center">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="truncate font-medium leading-snug">{activity.title}</h3>
          <span className="shrink-0 text-xs text-muted-foreground">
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
          <p className="text-xs text-muted-foreground/80">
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
    <section className="space-y-1">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-medium text-foreground">{title}</h2>
        <span className="text-xs text-muted-foreground">{activities.length}</span>
      </div>
      {activities.length === 0 ? (
        <p className="py-6 text-sm text-muted-foreground">{empty}</p>
      ) : (
        <div className="border-t border-border">
          {activities.map((a) => (
            <ActivityCard key={a.id} activity={a} />
          ))}
        </div>
      )}
    </section>
  );
}
