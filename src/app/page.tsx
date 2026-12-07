"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ActivityRail } from "@/components/activity-card";
import { QuickAddButton } from "@/components/quick-add";
import { ClientOnly } from "@/components/client-only";
import { InstallCard } from "@/components/install-prompt";
import { useShumiStore } from "@/lib/store";
import { suggestWhatNext } from "@/lib/recommend";
import { formatMinutes, formatRelative } from "@/lib/format";
import { Cover } from "@/components/cover";
import { Button } from "@/components/ui/button";
import { Compass } from "lucide-react";

export default function DashboardPage() {
  return (
    <ClientOnly
      fallback={
        <div className="space-y-4 pt-8">
          <div className="h-10 w-40 animate-pulse rounded-lg bg-white/10" />
          <div className="h-32 animate-pulse rounded-2xl bg-white/5" />
          <div className="h-24 animate-pulse rounded-2xl bg-white/5" />
        </div>
      }
    >
      <DashboardInner />
    </ClientOnly>
  );
}

function DashboardInner() {
  const hydrated = useShumiStore((s) => s.hydrated);
  const activities = useShumiStore((s) => s.activities);
  const sessions = useShumiStore((s) => s.sessions);
  const [now, setNow] = useState(0);

  useEffect(() => setNow(Date.now()), []);

  if (!hydrated || !now) {
    return (
      <div className="space-y-4 pt-8">
        <div className="h-10 w-40 animate-pulse rounded-lg bg-white/10" />
        <div className="h-32 animate-pulse rounded-2xl bg-white/5" />
      </div>
    );
  }

  const active = activities.filter((a) => a.status === "active");
  const onHold = activities.filter((a) => a.status === "on-hold");
  const upNext = activities.filter((a) => a.status === "up-next");
  const wishlist = activities.filter((a) => a.status === "wishlist");
  const completed = [...activities]
    .filter((a) => a.status === "completed")
    .slice(0, 4);
  const unfinished = activities.filter(
    (a) =>
      a.status === "active" ||
      a.status === "on-hold" ||
      a.status === "up-next",
  );
  const suggestion = suggestWhatNext(activities, "medium", 1, now)[0];
  const recentSessions = sessions.slice(0, 4);

  return (
    <div className="space-y-8">
      <header className="shumi-enter flex items-end justify-between gap-3">
        <div>
          <p className="text-xs tracking-[0.2em] text-[oklch(0.72_0.1_185)] lowercase">
            shumi
          </p>
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-medium tracking-tight text-white sm:text-4xl">
            Overview
          </h1>
          <p className="mt-1 max-w-md text-sm text-white/50">
            Active items, holds, wishlist, and recent sessions.
          </p>
        </div>
        <QuickAddButton />
      </header>

      <div className="shumi-enter shumi-enter-delay-1 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Active" value={String(active.length)} />
        <Stat label="On hold" value={String(onHold.length)} />
        <Stat label="In progress-ish" value={String(unfinished.length)} />
        <Stat
          label="Logged time"
          value={formatMinutes(
            activities.reduce((n, a) => n + a.totalMinutes, 0),
          )}
        />
      </div>

      <div className="shumi-enter shumi-enter-delay-1">
        <InstallCard />
      </div>

      {activities.length === 0 && (
        <section className="shumi-enter shumi-enter-delay-2 space-y-3 rounded-3xl border border-dashed border-white/15 bg-white/[0.03] p-5 text-center">
          <p className="font-[family-name:var(--font-display)] text-xl tracking-tight">
            Your library is empty
          </p>
          <p className="mx-auto max-w-sm text-sm text-white/50">
            Add the first hobby, show, game, or project you’re into. It lands on
            the wishlist until you make it active.
          </p>
          <div className="flex justify-center pt-1">
            <QuickAddButton />
          </div>
        </section>
      )}

      {suggestion && (
        <section className="shumi-enter shumi-enter-delay-2 overflow-hidden rounded-3xl border border-[oklch(0.72_0.12_185_/0.25)] bg-gradient-to-br from-[oklch(0.22_0.05_200)] to-[oklch(0.15_0.03_210)] p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[oklch(0.82_0.08_185)]">
              <Compass className="shumi-pulse size-4" />
              <h2 className="text-sm font-medium">Suggested next</h2>
            </div>
            <Button asChild size="sm" variant="ghost" className="text-white/60">
              <Link href="/next">More options</Link>
            </Button>
          </div>
          <Link
            href={`/activity/${suggestion.activity.id}`}
            className="flex gap-4 rounded-2xl transition hover:bg-white/[0.03]"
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
              <p className="text-sm text-white/55">{suggestion.reason}</p>
            </div>
          </Link>
        </section>
      )}

      <div className="shumi-enter shumi-enter-delay-3 space-y-8">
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
          <h2 className="text-sm font-medium tracking-wide text-white/55 uppercase">
            Recent touches
          </h2>
          {recentSessions.length === 0 ? (
            <p className="text-sm text-white/40">
              When you spend time on something, it shows up here.
            </p>
          ) : (
            <ul className="space-y-2">
              {recentSessions.map((s) => {
                const act = activities.find((a) => a.id === s.activityId);
                if (!act) return null;
                return (
                  <li key={s.id}>
                    <Link
                      href={`/activity/${act.id}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2.5 text-sm hover:bg-white/[0.05]"
                    >
                      <span className="truncate">{act.title}</span>
                      <span className="shrink-0 text-xs text-white/40">
                        {s.minutes ? `${s.minutes}m · ` : ""}
                        {formatRelative(s.date)}
                      </span>
                    </Link>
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
    <div className="rounded-2xl border border-white/8 bg-white/[0.03] px-3 py-3">
      <p className="text-[11px] tracking-wide text-white/40 uppercase">
        {label}
      </p>
      <p className="mt-1 font-[family-name:var(--font-display)] text-2xl text-white/95">
        {value}
      </p>
    </div>
  );
}
