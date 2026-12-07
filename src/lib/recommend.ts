import { estimatedFitMinutes } from "./format";
import type { Activity, TimeBudget } from "./types";
import { TIME_BUDGETS as budgets } from "./types";

export type Suggestion = {
  activity: Activity;
  reason: string;
  score: number;
};

function daysSince(iso?: string, now = Date.now()): number {
  if (!iso) return 999;
  const ms = now - new Date(iso).getTime();
  return Math.max(0, ms / (1000 * 60 * 60 * 24));
}

function budgetRange(budget: TimeBudget) {
  return budgets.find((b) => b.id === budget)!;
}

/**
 * Suggest 2–3 activities. Biases toward enjoyment and reconnection,
 * not "finish your backlog" guilt. Mixes neglected + high interest +
 * recently started so the same pick doesn't always win.
 */
export function suggestWhatNext(
  activities: Activity[],
  budget: TimeBudget,
  count = 3,
  now: number,
): Suggestion[] {
  const { minMinutes, maxMinutes } = budgetRange(budget);
  const pool = activities.filter((a) =>
    a.status === "active" || a.status === "up-next" || a.status === "on-hold",
  );

  if (pool.length === 0) {
    return activities
      .filter((a) => a.status === "wishlist")
      .slice(0, count)
      .map((activity) => ({
        activity,
        reason: "Nothing in motion — a wishlist pick if you feel like starting.",
        score: activity.interest,
      }));
  }

  const dayOfMonth = new Date(now).getDate();

  const scored = pool.map((activity) => {
    const est = estimatedFitMinutes(activity);
    const idle = daysSince(
      activity.lastActivityDate ?? activity.dateStarted,
      now,
    );
    const fits =
      est >= minMinutes * 0.5 && est <= maxMinutes * 1.35
        ? 1
        : est < minMinutes
          ? 0.55
          : 0.4;

    // Soft nudge for neglected, but cap so it never dominates
    const neglectBoost = Math.min(idle / 21, 1) * 1.4;
    const interestBoost = activity.interest * 1.35;
    const priorityBoost = activity.priority * 0.7;
    const recentlyStarted =
      daysSince(activity.dateStarted, now) < 14 && activity.status === "active"
        ? 1.2
        : 0;
    // Tiny deterministic jitter from id so ties feel varied day-to-day
    const daySalt =
      (activity.id.charCodeAt(activity.id.length - 1) + dayOfMonth) % 5;

    const score =
      fits * 3 +
      interestBoost +
      priorityBoost +
      neglectBoost +
      recentlyStarted +
      daySalt * 0.15;

    let reason = "Matches the time you have.";
    if (activity.interest >= 5) {
      reason = "You're excited about this one.";
    } else if (idle > 21 && activity.interest >= 3) {
      reason = "It's been a while — gentle reconnect, no pressure.";
    } else if (recentlyStarted) {
      reason = "Still fresh — good momentum window.";
    } else if (activity.status === "on-hold" && activity.interest >= 4) {
      reason = "On hold, but interest is still high.";
    } else if (activity.status === "up-next") {
      reason = "You already marked this as up next.";
    }

    // Micro sessions: prefer anime episodes / light custom
    if (budget === "micro" && activity.progress.kind === "anime") {
      reason = "One episode fits a short window.";
    }

    return { activity, reason, score: score * fits };
  });

  scored.sort((a, b) => b.score - a.score);

  // Diversify categories a bit in top picks
  const picked: Suggestion[] = [];
  const seenCats = new Set<string>();
  for (const s of scored) {
    if (picked.length >= count) break;
    if (
      picked.length > 0 &&
      seenCats.has(s.activity.category) &&
      scored.length > count
    ) {
      // skip same category once if we have alternatives
      const later = scored.find(
        (x) =>
          !picked.includes(x) &&
          !seenCats.has(x.activity.category) &&
          x.score > s.score * 0.75,
      );
      if (later) continue;
    }
    picked.push(s);
    seenCats.add(s.activity.category);
  }

  // Fill if diversification skipped too much
  for (const s of scored) {
    if (picked.length >= count) break;
    if (!picked.find((p) => p.activity.id === s.activity.id)) picked.push(s);
  }

  return picked;
}

export { budgets as TIME_BUDGETS };
