"use client";

import { useMemo, useState } from "react";
import { ActivityCard } from "@/components/activity-card";
import { Button } from "@/components/ui/button";
import { ClientOnly } from "@/components/client-only";
import { useShumiStore } from "@/lib/store";
import { useSoftActivate } from "@/components/soft-activate";
import { toast } from "sonner";
import type { Status } from "@/lib/types";
import { formatRelative, formatMinutes } from "@/lib/format";
import { Cover } from "@/components/cover";

export default function BacklogPage() {
  return (
    <ClientOnly
      fallback={<div className="h-40 animate-pulse rounded-2xl bg-white/5" />}
    >
      <BacklogInner />
    </ClientOnly>
  );
}

function BacklogInner() {
  const hydrated = useShumiStore((s) => s.hydrated);
  const activities = useShumiStore((s) => s.activities);
  const setStatus = useShumiStore((s) => s.setStatus);
  const [sort, setSort] = useState<"idle" | "time" | "interest">("idle");
  const [reviewId, setReviewId] = useState<string | null>(null);
  const soft = useSoftActivate();

  const backlog = useMemo(() => {
    const list = activities.filter(
      (a) => a.status === "on-hold" || a.status === "active" || a.status === "up-next",
    );
    list.sort((a, b) => {
      if (sort === "interest") return b.interest - a.interest;
      if (sort === "time") return b.totalMinutes - a.totalMinutes;
      const ad = a.lastActivityDate ?? a.dateStarted ?? a.dateAdded;
      const bd = b.lastActivityDate ?? b.dateStarted ?? b.dateAdded;
      return ad.localeCompare(bd); // oldest touch first
    });
    return list;
  }, [activities, sort]);

  const reviewing = activities.find((a) => a.id === reviewId);

  if (!hydrated) {
    return <div className="h-40 animate-pulse rounded-2xl bg-white/5" />;
  }

  function decide(status: Status) {
    if (!reviewing) return;
    if (status === "active") {
      soft.requestActivate(reviewing.id);
    } else {
      setStatus(reviewing.id, status);
      toast.message(
        status === "on-hold"
          ? "Still on hold — totally fine"
          : status === "wishlist"
            ? "Moved back to wishlist"
            : status === "let-go"
              ? "Let go — no guilt"
              : "Updated",
      );
    }
    setReviewId(null);
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-[family-name:var(--font-display)] text-3xl tracking-tight">
          On the back burner
        </h1>
        <p className="mt-1 max-w-lg text-sm text-white/50">
          Started, paused, or waiting. This is a shelf — not a to-do list. On
          hold forever is a valid choice.
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ["idle", "Longest idle"],
            ["interest", "Interest"],
            ["time", "Time invested"],
          ] as const
        ).map(([id, label]) => (
          <Button
            key={id}
            size="sm"
            variant={sort === id ? "default" : "outline"}
            className={sort === id ? "bg-white/15" : "border-white/15"}
            onClick={() => setSort(id)}
          >
            {label}
          </Button>
        ))}
      </div>

      <div className="space-y-2">
        {backlog.map((a) => (
          <div key={a.id} className="space-y-2">
            <ActivityCard activity={a} />
            <div className="flex justify-end px-1">
              <Button
                size="xs"
                variant="ghost"
                className="text-white/50"
                onClick={() => setReviewId(a.id)}
              >
                Quick review
              </Button>
            </div>
          </div>
        ))}
        {backlog.length === 0 && (
          <p className="rounded-2xl border border-dashed border-white/10 px-4 py-10 text-center text-sm text-white/40">
            No in-progress items. Your wishlist is in the library.
          </p>
        )}
      </div>

      {reviewing && (
        <div className="fixed inset-x-0 bottom-20 z-50 mx-auto max-w-lg px-4 md:bottom-8 md:left-56">
          <div className="rounded-3xl border border-white/15 bg-[oklch(0.14_0.025_210_/0.95)] p-4 shadow-2xl backdrop-blur-xl">
            <div className="mb-3 flex gap-3">
              <Cover
                src={reviewing.coverUrl}
                title={reviewing.title}
                category={reviewing.category}
                size="sm"
              />
              <div className="min-w-0">
                <p className="truncate font-medium">{reviewing.title}</p>
                <p className="text-xs text-white/45">
                  Last touch {formatRelative(reviewing.lastActivityDate)} ·{" "}
                  {formatMinutes(reviewing.totalMinutes)} invested · interest{" "}
                  {reviewing.interest}/5
                </p>
              </div>
            </div>
            <p className="mb-3 text-sm text-white/55">
              What feels true right now?
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button
                size="sm"
                className="bg-[oklch(0.72_0.12_185)] text-[oklch(0.16_0.03_210)]"
                onClick={() => decide("active")}
              >
                Resume
              </Button>
              <Button
                size="sm"
                variant="secondary"
                className="bg-white/10"
                onClick={() => decide("on-hold")}
              >
                Keep on hold
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="border-white/15"
                onClick={() => decide("wishlist")}
              >
                Wishlist
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="border-white/15 text-white/70"
                onClick={() => decide("let-go")}
              >
                Let go
              </Button>
            </div>
            <Button
              variant="ghost"
              className="mt-2 w-full text-white/40"
              onClick={() => setReviewId(null)}
            >
              Close
            </Button>
          </div>
        </div>
      )}
      {soft.dialog}
    </div>
  );
}
