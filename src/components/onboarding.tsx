"use client";

import { Button } from "@/components/ui/button";
import { requestQuickAdd } from "@/components/quick-add";
import { useShumiStore } from "@/lib/store";

/**
 * First run: one screen that says what shumi is for, then straight to adding
 * the first thing. Everything else is learned by using it.
 */
export function Onboarding() {
  const hydrated = useShumiStore((s) => s.hydrated);
  const completed = useShumiStore((s) => s.settings.onboardingCompleted);
  const hasItems = useShumiStore((s) => s.activities.length > 0);
  const updateSettings = useShumiStore((s) => s.updateSettings);

  if (!hydrated || completed) return null;

  function finish(addFirst: boolean) {
    updateSettings({ onboardingCompleted: true });
    if (addFirst) requestQuickAdd();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shumi-onboarding-title"
      aria-describedby="shumi-onboarding-body"
    >
      <div className="flex w-full max-w-md flex-col space-y-6 rounded-t-xl border border-border bg-popover px-5 pt-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:rounded-xl">
        <div className="space-y-3">
          <h2
            id="shumi-onboarding-title"
            className="font-[family-name:var(--font-display)] text-3xl leading-tight "
          >
            Everything you’re into, in one place
          </h2>
          <p
            id="shumi-onboarding-body"
            className="text-base leading-relaxed text-muted-foreground"
          >
            Add the shows, games and projects you’re on or want to start. When
            you spend time on one, log it with a tap. No timers, no streaks.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row-reverse">
          <Button
            type="button"
            size="touch"
            className="w-full sm:flex-1"
            onClick={() => finish(!hasItems)}
          >
            {hasItems ? "Open shumi" : "Add your first hobby"}
          </Button>
          {!hasItems && (
            <Button
              type="button"
              variant="ghost"
              size="touch"
              className="w-full sm:flex-1"
              onClick={() => finish(false)}
            >
              Look around first
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
