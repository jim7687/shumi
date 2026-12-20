import { estimatedFitMinutes } from "./format";
import type { Activity, SessionLog, TimeBudget } from "./types";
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

/** Rank activities by time fit, interest, priority, and idle time. */
export function suggestWhatNext(
  activities: Activity[],
  budget: TimeBudget,
  count = 3,
  now: number,
  sessions: SessionLog[] = [],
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
        reason: "No active items yet. Wishlist option.",
        score: activity.interest,
      }));
  }

  const dayOfMonth = new Date(now).getDate();

  // Latest log per activity (sessions are stored newest first).
  const latestLog = new Map<string, SessionLog>();
  for (const ses of sessions) {
    if (!latestLog.has(ses.activityId)) latestLog.set(ses.activityId, ses);
  }

  const scored = pool.map((activity) => {
    const est = estimatedFitMinutes(activity);
    const lastTouch = activity.lastActivityDate ?? activity.dateStarted;
    // Never-touched items count as idle since they were added, not forever.
    const idle = daysSince(lastTouch ?? activity.dateAdded, now);
    const keepGoing = latestLog.get(activity.id)?.wantToContinue;
    const fits =
      est >= minMinutes * 0.5 && est <= maxMinutes * 1.35
        ? 1
        : est < minMinutes
          ? 0.55
          : 0.4;

    // Idle boost, capped so it does not dominate ranking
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

    const keepGoingBoost =
      keepGoing === true ? 1.5 : keepGoing === false ? -0.5 : 0;

    const score =
      fits * 3 +
      keepGoingBoost +
      interestBoost +
      priorityBoost +
      neglectBoost +
      recentlyStarted +
      daySalt * 0.15;

    let reason =
      fits === 1
        ? "Fits the time you selected."
        : est < minMinutes
          ? `Quick one (~${est}m), with time to spare.`
          : `Runs longer (~${est}m) than your time, but ranks high.`;
    if (keepGoing === true) {
      reason = "You wanted to keep going last time.";
    } else if (activity.interest >= 5) {
      reason = "High interest rating.";
    } else if (lastTouch && idle > 21 && activity.interest >= 4) {
      reason = `Not touched in ${Math.floor(idle)} days; interest still high.`;
    } else if (recentlyStarted) {
      reason = "Started recently.";
    } else if (activity.status === "on-hold" && activity.interest >= 4) {
      reason = "On hold with high interest.";
    } else if (activity.status === "up-next") {
      reason = "Next on your list.";
    }

    if (
      budget === "micro" &&
      activity.progress.kind === "anime" &&
      fits === 1 &&
      keepGoing !== true
    ) {
      reason = "Short session: one episode fits.";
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
