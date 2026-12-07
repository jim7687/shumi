"use client";

import { useState } from "react";
import { Compass, Library, PauseCircle, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useShumiStore } from "@/lib/store";
import { cn } from "cn";

const STEPS = [
  {
    id: "welcome",
    icon: Sparkles,
    title: "Your hobby manager",
    body: "Track anime, games, gunpla, and anything else you start. See what’s active, parked, up next, or on the wishlist.",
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
    title: "Statuses that match reality",
    body: "Use On hold when you pause something. Completing and letting go are both available. If you activate a lot at once, shumi can warn you without blocking.",
  },
  {
    id: "pick",
    icon: Compass,
    title: "Pick and log",
    body: "On Pick, choose how much time you have and get a few suggestions. When you finish a session, log it with “I spent time on this.” There is no timer.",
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
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shumi-onboarding-title"
    >
      <div className="shumi-enter w-full max-w-md overflow-hidden rounded-3xl border border-white/12 bg-[oklch(0.15_0.025_210)] shadow-2xl">
        <div className="flex items-center justify-between px-5 pt-4">
          <p className="text-xs tracking-[0.18em] text-[oklch(0.72_0.1_185)] lowercase">
            shumi
          </p>
          <button
            type="button"
            onClick={finish}
            className="text-sm text-white/45 transition hover:text-white/75"
          >
            Skip
          </button>
        </div>

        <div className="space-y-5 px-5 pb-6 pt-6">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-[oklch(0.72_0.12_185_/0.15)] text-[oklch(0.82_0.08_185)]">
            <Icon className="size-6" strokeWidth={1.75} />
          </div>
          <div className="space-y-2">
            <h2
              id="shumi-onboarding-title"
              className="font-[family-name:var(--font-display)] text-2xl leading-tight tracking-tight"
            >
              {current.title}
            </h2>
            <p className="text-sm leading-relaxed text-white/55">
              {current.body}
            </p>
          </div>

          <div className="flex items-center gap-1.5" aria-hidden>
            {STEPS.map((s, i) => (
              <span
                key={s.id}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  i === step
                    ? "w-6 bg-[oklch(0.72_0.12_185)]"
                    : "w-1.5 bg-white/20",
                )}
              />
            ))}
          </div>

          <div className="flex gap-2">
            {step > 0 && (
              <Button
                type="button"
                variant="outline"
                className="flex-1 border-white/15"
                onClick={() => setStep((s) => s - 1)}
              >
                Back
              </Button>
            )}
            <Button
              type="button"
              className="flex-1 bg-[oklch(0.72_0.12_185)] text-[oklch(0.16_0.03_210)] hover:bg-[oklch(0.78_0.11_185)]"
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
