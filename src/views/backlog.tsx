"use client";

import { useMemo, useState } from "react";
import { ActivityCard } from "@/components/activity-card";
import { Button } from "@/components/ui/button";
import { useShumiStore } from "@/lib/store";
import { useSoftActivate } from "@/components/soft-activate";
import { toast } from "sonner";
import type { Status } from "@/lib/types";
import { formatRelative, formatMinutes } from "@/lib/format";
import { Cover } from "@/components/cover";
import { cn } from "cn";

export function BacklogView() {
  const activities = useShumiStore((s) => s.activities);
  const setStatus = useShumiStore((s) => s.setStatus);
  const [sort, setSort] = useState<"idle" | "time" | "interest">("idle");
  const [reviewId, setReviewId] = useState<string | null>(null);
  const soft = useSoftActivate();

  const backlog = useMemo(() => {
    const list = activities.filter(
      (a) =>
        a.status === "on-hold" ||
        a.status === "active" ||
        a.status === "up-next",
    );
    list.sort((a, b) => {
      if (sort === "interest") return b.interest - a.interest;
      if (sort === "time") return b.totalMinutes - a.totalMinutes;
      const ad = a.lastActivityDate ?? a.dateStarted ?? a.dateAdded;
      const bd = b.lastActivityDate ?? b.dateStarted ?? b.dateAdded;
      return ad.localeCompare(bd);
    });
    return list;
  }, [activities, sort]);

  const reviewing = activities.find((a) => a.id === reviewId);

  function decide(status: Status) {
    if (!reviewing) return;
    if (status === "active") {
      soft.requestActivate(reviewing.id);
    } else {
      setStatus(reviewing.id, status);
      toast.message(
        status === "on-hold"
          ? "Kept on hold"
          : status === "wishlist"
            ? "Moved to wishlist"
            : status === "let-go"
              ? "Marked as let go"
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
        <p className="mt-1 max-w-lg text-sm text-muted-foreground">
          Active, on-hold, and up-next items. Sort and review status here.
        </p>
      </header>

      <div className="flex flex-wrap gap-x-4 gap-y-2 border-b border-border pb-2">
        {(
          [
            ["idle", "Longest idle"],
            ["interest", "Interest"],
            ["time", "Time invested"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSort(id)}
            className={cn(
              "text-sm transition",
              sort === id
                ? "font-medium text-foreground underline underline-offset-4"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="border-t border-border">
        {backlog.map((a) => (
          <div key={a.id} className="border-b border-border last:border-b-0">
            <ActivityCard activity={a} />
            <div className="-mt-1 flex justify-end pb-2">
              <Button
                size="xs"
                variant="ghost"
                className="text-muted-foreground"
                onClick={() => setReviewId(a.id)}
              >
                Quick review
              </Button>
            </div>
          </div>
        ))}
        {backlog.length === 0 && (
          <p className="py-10 text-center text-sm text-muted-foreground">
            No in-progress items. Your wishlist is in the library.
          </p>
        )}
      </div>

      {reviewing && (
        <div className="fixed inset-x-0 bottom-20 z-50 mx-auto max-w-lg px-4 md:bottom-8 md:left-56">
          <div className="border border-border bg-popover p-4 text-popover-foreground shadow-sm">
            <div className="mb-3 flex gap-3">
              <Cover
                src={reviewing.coverUrl}
                title={reviewing.title}
                category={reviewing.category}
                size="sm"
              />
              <div className="min-w-0">
                <p className="truncate font-medium">{reviewing.title}</p>
                <p className="text-xs text-muted-foreground">
                  Last touch {formatRelative(reviewing.lastActivityDate)} ·{" "}
                  {formatMinutes(reviewing.totalMinutes)} invested · interest{" "}
                  {reviewing.interest}/5
                </p>
              </div>
            </div>
            <p className="mb-3 text-sm text-muted-foreground">Set a new status:</p>
            <div className="grid grid-cols-2 gap-2">
              <Button size="sm" onClick={() => decide("active")}>
                Resume
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => decide("on-hold")}
              >
                Keep on hold
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => decide("wishlist")}
              >
                Wishlist
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => decide("let-go")}
              >
                Let go
              </Button>
            </div>
            <Button
              variant="ghost"
              className="mt-2 w-full text-muted-foreground"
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
