"use client";

import { useMemo, useState } from "react";
import { Cover } from "@/components/cover";
import { Button } from "@/components/ui/button";
import { LogTouchButton } from "@/components/log-touch";
import { useTabs } from "@/components/tabs";
import { useShumiStore } from "@/lib/store";
import { suggestWhatNext } from "@/lib/recommend";
import { TIME_BUDGETS, type TimeBudget } from "@/lib/types";
import { progressSummary } from "@/lib/format";
import { useNow } from "@/lib/use-now";
import { cn } from "cn";

export function WhatNextView() {
  const activities = useShumiStore((s) => s.activities);
  const [budget, setBudget] = useState<TimeBudget>("medium");
  const [pickedId, setPickedId] = useState<string | null>(null);
  const now = useNow();
  const { openActivity } = useTabs();

  const suggestions = useMemo(
    () => (now ? suggestWhatNext(activities, budget, 3, now) : []),
    [activities, budget, now],
  );

  const picked = activities.find((a) => a.id === pickedId);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-[family-name:var(--font-display)] text-3xl tracking-tight">
          What should I do?
        </h1>
        <p className="mt-1 max-w-lg text-sm text-muted-foreground">
          Choose how much time you have. shumi suggests a few activities that
          fit.
        </p>
      </header>

      <div className="flex flex-wrap gap-1.5">
        {TIME_BUDGETS.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => {
              setBudget(b.id);
              setPickedId(null);
            }}
            className={cn(
              "shumi-chip border px-3.5 py-2 text-sm",
              budget === b.id
                ? "border-primary/30 bg-primary text-primary-foreground"
                : "border-border/80 bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {b.label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {suggestions.map((s, i) => (
          <div key={s.activity.id} className="shumi-panel p-4">
            <div className="flex gap-4">
              <Cover
                src={s.activity.coverUrl}
                title={s.activity.title}
                category={s.activity.category}
                size="md"
              />
              <div className="min-w-0 flex-1 space-y-3">
                <div>
                  <p className="text-xs font-medium tracking-wide text-primary">
                    Option {i + 1}
                  </p>
                  <button
                    type="button"
                    onClick={() => openActivity(s.activity.id)}
                    className="font-[family-name:var(--font-display)] text-xl leading-tight hover:underline"
                  >
                    {s.activity.title}
                  </button>
                  <p className="mt-1 text-sm text-muted-foreground">{s.reason}</p>
                  <p className="text-xs text-muted-foreground">
                    {progressSummary(s.activity.progress)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => setPickedId(s.activity.id)}>
                    This one
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openActivity(s.activity.id)}
                  >
                    Open
                  </Button>
                </div>
              </div>
            </div>
            {pickedId === s.activity.id && picked && (
              <div className="mt-4 border-t border-border pt-4 shumi-fade-in">
                <p className="mb-2 text-sm text-muted-foreground">
                  Log the session when you’re done, or open the activity and
                  start.
                </p>
                <LogTouchButton activity={picked} />
              </div>
            )}
          </div>
        ))}
        {suggestions.length === 0 && (
          <p className="rounded-xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
            Add a few hobbies first, then come back.
          </p>
        )}
      </div>
    </div>
  );
}
