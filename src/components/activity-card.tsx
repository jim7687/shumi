"use client";

import Link from "next/link";
import { Cover } from "./cover";
import { Badge } from "@/components/ui/badge";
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

  return (
    <Link
      href={`/activity/${activity.id}`}
      className={cn(
        "group flex gap-3 rounded-2xl border border-white/8 bg-white/[0.03] p-3 transition hover:border-white/15 hover:bg-white/[0.05] active:scale-[0.99]",
        compact && "p-2.5",
      )}
    >
      <Cover
        src={activity.coverUrl}
        title={activity.title}
        category={activity.category}
        size={compact ? "sm" : "md"}
      />
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="truncate font-medium leading-snug text-white/95">
            {activity.title}
          </h3>
          <Badge
            variant="secondary"
            className="shrink-0 border-0 bg-white/8 text-[10px] font-normal text-white/70"
          >
            {statusLabel(activity.status)}
          </Badge>
        </div>
        <p className="text-xs text-white/45">
          {categoryLabel(
            activity.category,
            activity.customCategoryLabel,
            customCategories,
          )}
          {" · "}
          {progressSummary(activity.progress)}
        </p>
        {!compact && (
          <p className="text-xs text-white/35">
            Last touch {formatRelative(activity.lastActivityDate)}
            {" · "}
            Interest {activity.interest}/5
          </p>
        )}
      </div>
    </Link>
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
      <div className="flex items-baseline justify-between">
        <h2 className="text-sm font-medium tracking-wide text-white/55 uppercase">
          {title}
        </h2>
        <span className="text-xs text-white/35">{activities.length}</span>
      </div>
      {activities.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-white/10 px-4 py-6 text-sm text-white/40">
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
