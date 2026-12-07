"use client";

import { useState } from "react";
import { Compass, Library, PauseCircle, List } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useShumiStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const STEPS = [
  {
    id: "welcome",
    icon: List,
    title: "Your hobby manager",
    body: "Keep a library of hobbies and media you start. See what’s active, on hold, up next, or on the wishlist.",
  },
  {
    id: "library",
    icon: Library,
    title: "Build your library",
    body: "Add a title (and a cover if you want). New items go to Wishlist by default. Promote them to Up next or Active when you start.",
  },
  {
    id: "hold",
    icon: PauseCircle,
    title: "Statuses",
    body: "Use On hold for paused items. Completing and letting go are also available. Settings can set an active-item limit.",
  },
  {
    id: "pick",
    icon: Compass,
    title: "Pick and log",
    body: "On Pick, choose a time budget and get suggestions. Log a session with “I spent time on this.” There is no timer.",
  },
] as const;

export function Onboarding() {
  const hydrated = useShumiStore((s) => s.hydrated);
  const completed = useShumiStore((s) => s.settings.onboardingCompleted);
  const updateSettings = useShumiStore((s) => s.updateSettings);
  const [step, setStep] = useState(0);

  if (!hydrated || completed) return null;

  function finish() {
    updateSettings({ onboardingCompleted: true });
  }

  const current = STEPS[step];
  const Icon = current.icon;
  const isLast = step === STEPS.length - 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-background/75 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shumi-onboarding-title"
    >
      <div className="shumi-fade-in-slow flex w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-border bg-popover shadow-lg shadow-black/5 sm:rounded-2xl">
        <div className="flex items-center justify-between px-5 pt-[max(1rem,env(safe-area-inset-top))] sm:pt-5">
          <p className="text-xs tracking-[0.16em] text-[var(--shumi-brand)] lowercase">
            shumi
          </p>
          <button
            type="button"
            onClick={finish}
            className="inline-flex min-h-11 items-center px-2 text-base text-muted-foreground transition hover:text-foreground"
          >
            Skip
          </button>
        </div>

        <div
          key={current.id}
          className="shumi-fade-in flex flex-1 flex-col space-y-6 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4"
        >
          <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Icon className="size-7" strokeWidth={1.75} />
          </div>
          <div className="space-y-3">
            <h2
              id="shumi-onboarding-title"
              className="font-[family-name:var(--font-display)] text-3xl leading-tight tracking-tight"
            >
              {current.title}
            </h2>
            <p className="text-base leading-relaxed text-muted-foreground">
              {current.body}
            </p>
          </div>

          <div className="flex items-center gap-2" aria-hidden>
            {STEPS.map((s, i) => (
              <span
                key={s.id}
                className={cn(
                  "h-2 rounded-full transition-all",
                  i === step ? "w-7 bg-primary" : "w-2 bg-muted-foreground/25",
                )}
              />
            ))}
          </div>

          <div className="flex flex-col gap-3 pt-1 sm:flex-row">
            {step > 0 && (
              <Button
                type="button"
                variant="outline"
                size="touch"
                className="w-full flex-1"
                onClick={() => setStep((s) => s - 1)}
              >
                Back
              </Button>
            )}
            <Button
              type="button"
              size="touch"
              className="w-full flex-1"
              onClick={() => {
                if (isLast) finish();
                else setStep((s) => s + 1);
              }}
            >
              {isLast ? "Open shumi" : "Next"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
