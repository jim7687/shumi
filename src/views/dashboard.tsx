"use client";

import { ActivityRail } from "@/components/activity-card";
import { QuickAddButton } from "@/components/quick-add";
import { InstallCard } from "@/components/install-prompt";
import { useTabs } from "@/components/tabs";
import { useShumiStore } from "@/lib/store";
import { suggestWhatNext } from "@/lib/recommend";
import { formatMinutes, formatRelative } from "@/lib/format";
import { useNow } from "@/lib/use-now";
import { Cover } from "@/components/cover";
import { Button } from "@/components/ui/button";
import { Compass } from "lucide-react";

export function DashboardView() {
  const activities = useShumiStore((s) => s.activities);
  const sessions = useShumiStore((s) => s.sessions);
  const now = useNow();
  const { go, openActivity } = useTabs();

  const active = activities.filter((a) => a.status === "active");
  const onHold = activities.filter((a) => a.status === "on-hold");
  const upNext = activities.filter((a) => a.status === "up-next");
  const wishlist = activities.filter((a) => a.status === "wishlist");
  const completed = activities
    .filter((a) => a.status === "completed")
    .slice(0, 4);
  const unfinished = activities.filter(
    (a) =>
      a.status === "active" ||
      a.status === "on-hold" ||
      a.status === "up-next",
  );
  const suggestion = now
    ? suggestWhatNext(activities, "medium", 1, now)[0]
    : undefined;
  const recentSessions = sessions.slice(0, 4);

  return (
    <div className="space-y-8">
      <header className="flex items-end justify-between gap-3">
        <div>
          <p className="text-xs tracking-[0.16em] text-[var(--shumi-brand)] lowercase">
            shumi
          </p>
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-medium tracking-tight sm:text-4xl">
            Overview
          </h1>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Active items, holds, wishlist, and recent sessions.
          </p>
        </div>
        <QuickAddButton />
      </header>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Active" value={String(active.length)} />
        <Stat label="On hold" value={String(onHold.length)} />
        <Stat label="In progress" value={String(unfinished.length)} />
        <Stat
          label="Logged time"
          value={formatMinutes(
            activities.reduce((n, a) => n + a.totalMinutes, 0),
          )}
        />
      </dl>

      <InstallCard />

      {activities.length === 0 && (
        <section className="shumi-panel space-y-3 px-5 py-8 text-center">
          <p className="font-[family-name:var(--font-display)] text-xl tracking-tight">
            Your library is empty
          </p>
          <p className="mx-auto max-w-sm text-sm text-muted-foreground">
            Add the first item. New entries go to the wishlist until you set
            them active.
          </p>
          <div className="flex justify-center pt-1">
            <QuickAddButton />
          </div>
        </section>
      )}

      {suggestion && (
        <section className="shumi-panel space-y-3 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-primary">
              <Compass className="size-4" />
              <h2 className="text-sm font-medium text-foreground">
                Suggested next
              </h2>
            </div>
            <Button
              size="sm"
              variant="ghost"
              className="text-muted-foreground"
              onClick={() => go("next")}
            >
              More options
            </Button>
          </div>
          <button
            type="button"
            onClick={() => openActivity(suggestion.activity.id)}
            className="group flex w-full gap-4 rounded-xl text-left transition hover:bg-accent/40"
          >
            <Cover
              src={suggestion.activity.coverUrl}
              title={suggestion.activity.title}
              category={suggestion.activity.category}
              size="lg"
            />
            <div className="min-w-0 space-y-1 self-center">
              <p className="font-[family-name:var(--font-display)] text-xl leading-tight">
                {suggestion.activity.title}
              </p>
              <p className="text-sm text-muted-foreground">
                {suggestion.reason}
              </p>
            </div>
          </button>
        </section>
      )}

      <div className="space-y-8">
        <ActivityRail
          title="Active now"
          activities={active}
          empty="Nothing marked active. Check Wishlist or Up next."
        />
        <ActivityRail title="Up next" activities={upNext} />
        <ActivityRail title="On hold" activities={onHold.slice(0, 4)} />
        <ActivityRail title="Wishlist" activities={wishlist.slice(0, 4)} />
        {completed.length > 0 && (
          <ActivityRail title="Recently completed" activities={completed} />
        )}

        <section className="space-y-3">
          <h2 className="text-sm font-medium tracking-wide text-muted-foreground">
            Recent touches
          </h2>
          {recentSessions.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              When you spend time on something, it shows up here.
            </p>
          ) : (
            <ul className="space-y-2">
              {recentSessions.map((s) => {
                const act = activities.find((a) => a.id === s.activityId);
                if (!act) return null;
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => openActivity(act.id)}
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-border/80 bg-card px-3 py-2.5 text-left text-sm transition hover:bg-accent/40"
                    >
                      <span className="truncate">{act.title}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {s.minutes ? `${s.minutes}m · ` : ""}
                        {formatRelative(s.date)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="shumi-panel px-3 py-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-[family-name:var(--font-display)] text-2xl">
        {value}
      </dd>
    </div>
  );
}
