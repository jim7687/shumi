"use client";

import { PageHeader } from "@/components/page-header";
import { useMemo, useState } from "react";
import { Cover } from "@/components/cover";
import { FeaturedPick, ItemList } from "@/components/activity-card";
import { ActivityLink, TabLink } from "@/components/tabs";
import { useShumiStore } from "@/lib/store";
import { suggestWhatNext } from "@/lib/recommend";
import { TIME_BUDGETS, type TimeBudget } from "@/lib/types";
import { useNow } from "@/lib/use-now";
import { Button } from "@/components/ui/button";

export function WhatNextView() {
  const activities = useShumiStore((s) => s.activities);
  const sessions = useShumiStore((s) => s.sessions);
  const [budget, setBudget] = useState<TimeBudget>("medium");
  const now = useNow();

  const suggestions = useMemo(
    () => (now ? suggestWhatNext(activities, budget, 3, now, sessions) : []),
    [activities, budget, now, sessions],
  );
  const [top, ...others] = suggestions;

  return (
    <div className="space-y-8">
      <PageHeader
        title="What should I do?"
        subtitle="Something that fits the time you have."
      />

      <fieldset className="space-y-3">
        <legend className="text-base font-semibold text-foreground">
          How much time do you have?
        </legend>
        {/* Five equal columns that never wrap: the range, with its unit under it. */}
        <div className="grid grid-cols-5 gap-1.5 sm:max-w-lg">
          {TIME_BUDGETS.map((b) => {
            const [range, ...unit] = b.label.split(" ");
            return (
              <Button
                key={b.id}
                type="button"
                aria-pressed={budget === b.id}
                aria-label={b.label}
                variant={budget === b.id ? "default" : "outline"}
                onClick={() => setBudget(b.id)}
                className="h-auto min-h-14 w-full flex-col gap-0 px-1 py-2"
              >
                <span className="text-sm font-semibold">{range}</span>
                <span className="text-xs font-normal opacity-80">
                  {unit.join(" ")}
                </span>
              </Button>
            );
          })}
        </div>
      </fieldset>

      {top ? (
        <section aria-labelledby="pick-top-heading" className="space-y-3">
          <h2
            id="pick-top-heading"
            className="text-base font-semibold text-foreground"
          >
            Best fit
          </h2>
          <FeaturedPick activity={top.activity} reason={top.reason} titleId="pick-top" />
        </section>
      ) : (
        <p className="py-8 text-sm text-muted-foreground">
          Nothing to suggest yet.{" "}
          <TabLink
            tab="library"
            className="font-medium text-primary-ink underline-offset-4 hover:underline"
          >
            Add a few things to your library
          </TabLink>{" "}
          and come back.
        </p>
      )}

      {others.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-foreground">
            Also fits
          </h2>
          <ItemList>
            {others.map((s) => (
              <li key={s.activity.id}>
                <ActivityLink
                  id={s.activity.id}
                  className="flex min-w-0 items-center gap-3 px-3 py-3 transition-colors hover:bg-muted/50"
                >
                  <Cover
                    src={s.activity.coverUrl}
                    title={s.activity.title}
                    category={s.activity.category}
                    size="sm"
                  />
                  <span className="min-w-0">
                    <span className="block truncate font-medium">
                      {s.activity.title}
                    </span>
                    <span className="block text-sm text-muted-foreground">
                      {s.reason}
                    </span>
                  </span>
                </ActivityLink>
              </li>
            ))}
          </ItemList>
        </section>
      )}
    </div>
  );
}
