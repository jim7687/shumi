"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Cover } from "@/components/cover";
import { Button } from "@/components/ui/button";
import { LogTouchButton } from "@/components/log-touch";
import { ClientOnly } from "@/components/client-only";
import { useShumiStore } from "@/lib/store";
import { suggestWhatNext } from "@/lib/recommend";
import { TIME_BUDGETS, type TimeBudget } from "@/lib/types";
import { progressSummary } from "@/lib/format";
import { cn } from "cn";

export default function WhatNextPage() {
  return (
    <ClientOnly
      fallback={<div className="h-40 animate-pulse rounded-2xl bg-white/5" />}
    >
      <WhatNextInner />
    </ClientOnly>
  );
}

function WhatNextInner() {
  const hydrated = useShumiStore((s) => s.hydrated);
  const activities = useShumiStore((s) => s.activities);
  const [budget, setBudget] = useState<TimeBudget>("medium");
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => setNow(Date.now()), []);

  const suggestions = useMemo(
    () => (now ? suggestWhatNext(activities, budget, 3, now) : []),
    [activities, budget, now],
  );

  const picked = activities.find((a) => a.id === pickedId);

  if (!hydrated || !now) {
    return <div className="h-40 animate-pulse rounded-2xl bg-white/5" />;
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-[family-name:var(--font-display)] text-3xl tracking-tight">
          What should I do?
        </h1>
        <p className="mt-1 max-w-lg text-sm text-white/50">
          Tell shumi how much time you have. You’ll get a few options — not a
          lecture about finishing things.
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        {TIME_BUDGETS.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => {
              setBudget(b.id);
              setPickedId(null);
            }}
            className={cn(
              "rounded-full px-3.5 py-2 text-sm transition",
              budget === b.id
                ? "bg-[oklch(0.72_0.12_185)] text-[oklch(0.16_0.03_210)]"
                : "bg-white/5 text-white/65 ring-1 ring-white/10",
            )}
          >
            {b.label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {suggestions.map((s, i) => (
          <div
            key={s.activity.id}
            className="shumi-enter rounded-3xl border border-white/8 bg-white/[0.03] p-4"
            style={{ animationDelay: `${i * 0.05}s` }}
          >
            <div className="flex gap-4">
              <Cover
                src={s.activity.coverUrl}
                title={s.activity.title}
                category={s.activity.category}
                size="md"
              />
              <div className="min-w-0 flex-1 space-y-2">
                <div>
                  <p className="text-[11px] tracking-wide text-[oklch(0.75_0.08_185)] uppercase">
                    Option {i + 1}
                  </p>
                  <Link
                    href={`/activity/${s.activity.id}`}
                    className="font-[family-name:var(--font-display)] text-xl leading-tight hover:underline"
                  >
                    {s.activity.title}
                  </Link>
                  <p className="mt-1 text-sm text-white/50">{s.reason}</p>
                  <p className="text-xs text-white/35">
                    {progressSummary(s.activity.progress)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    className="bg-[oklch(0.72_0.12_185)] text-[oklch(0.16_0.03_210)]"
                    onClick={() => setPickedId(s.activity.id)}
                  >
                    This one
                  </Button>
                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="border-white/15"
                  >
                    <Link href={`/activity/${s.activity.id}`}>Open</Link>
                  </Button>
                </div>
              </div>
            </div>
            {pickedId === s.activity.id && picked && (
              <div className="mt-4 border-t border-white/10 pt-4">
                <p className="mb-2 text-sm text-white/55">
                  Nice. Log a touch when you’re done — or skip if you just want
                  to dive in.
                </p>
                <LogTouchButton activity={picked} />
              </div>
            )}
          </div>
        ))}
        {suggestions.length === 0 && (
          <p className="rounded-2xl border border-dashed border-white/10 px-4 py-10 text-center text-sm text-white/40">
            Add a few hobbies first, then come back.
          </p>
        )}
      </div>
    </div>
  );
}
