"use client";

import { useState } from "react";
import { Compass, Library, PauseCircle, List } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useShumiStore } from "@/lib/store";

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
      className="fixed inset-0 z-50 flex items-end justify-center bg-background/80 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shumi-onboarding-title"
    >
      <div className="w-full max-w-md border border-border bg-popover">
        <div className="flex items-center justify-between border-b border-border px-5 py-3">
          <p className="text-xs tracking-[0.16em] text-[var(--shumi-brand)] lowercase">
            shumi
          </p>
          <button
            type="button"
            onClick={finish}
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            Skip
          </button>
        </div>

        <div className="space-y-5 px-5 py-6">
          <Icon className="size-6 text-muted-foreground" strokeWidth={1.5} />
          <div className="space-y-2">
            <h2
              id="shumi-onboarding-title"
              className="font-[family-name:var(--font-display)] text-2xl leading-tight tracking-tight"
            >
              {current.title}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {current.body}
            </p>
          </div>

          <p className="text-xs text-muted-foreground" aria-hidden>
            {step + 1} / {STEPS.length}
          </p>

          <div className="flex gap-2">
            {step > 0 && (
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => setStep((s) => s - 1)}
              >
                Back
              </Button>
            )}
            <Button
              type="button"
              className="flex-1"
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
