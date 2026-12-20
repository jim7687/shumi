import { formatDistanceToNowStrict, format, parseISO, isValid } from "date-fns";
import {
  CATEGORY_LABELS,
  type Activity,
  type BuiltinCategory,
  type CategoryId,
  type Progress,
  type Status,
  STATUS_LABELS,
} from "./types";

export function categoryLabel(
  category: CategoryId,
  customLabel?: string,
  customCategories: { id: string; label: string }[] = [],
): string {
  if (category in CATEGORY_LABELS) {
    return CATEGORY_LABELS[category as BuiltinCategory];
  }
  if (customLabel) return customLabel;
  const found = customCategories.find((c) => c.id === category);
  return found?.label ?? category;
}

export function statusLabel(status: Status): string {
  return STATUS_LABELS[status];
}

export function formatRelative(iso?: string): string {
  if (!iso) return "Never";
  const d = parseISO(iso);
  if (!isValid(d)) return "—";
  return formatDistanceToNowStrict(d, { addSuffix: true });
}

export function formatShortDate(iso?: string): string {
  if (!iso) return "—";
  const d = parseISO(iso);
  if (!isValid(d)) return "—";
  return format(d, "MMM d, yyyy");
}

export function formatMinutes(total: number): string {
  if (!total || total <= 0) return "0m";
  if (total < 60) return `${total}m`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

export function progressSummary(progress: Progress): string {
  switch (progress.kind) {
    case "anime": {
      const total = progress.totalEpisodes
        ? ` / ${progress.totalEpisodes}`
        : "";
      return `Ep ${progress.currentEpisode}${total}`;
    }
    case "game": {
      const bits = [
        progress.hoursPlayed ? `${progress.hoursPlayed}h played` : "Not played yet",
      ];
      if (progress.percentComplete != null) {
        bits.push(`${progress.percentComplete}%`);
      }
      if (progress.location) bits.push(progress.location);
      return bits.join(" · ");
    }
    case "gunpla": {
      const grade = progress.kitGrade ? ` · ${progress.kitGrade}` : "";
      return `${capitalize(progress.stage)}${grade}`;
    }
    case "custom": {
      if (progress.current != null) {
        const total = progress.total != null ? ` / ${progress.total}` : "";
        // "Chapter 3 / 10", or "Step 3" when the user gave no unit.
        const label = progress.label?.trim() || "Step";
        return `${label} ${progress.current}${total}`;
      }
      if (progress.percentComplete != null) {
        return `${progress.percentComplete}%`;
      }
      return progress.notes?.slice(0, 40) || "No progress yet";
    }
  }
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function defaultProgressForCategory(
  category: CategoryId,
): Progress {
  if (category === "anime" || category === "tv-shows") {
    return { kind: "anime", currentEpisode: 0 };
  }
  if (category === "video-games") {
    return { kind: "game", hoursPlayed: 0 };
  }
  if (category === "gunpla") {
    return { kind: "gunpla", stage: "wishlist" };
  }
  if (category === "movies") {
    return { kind: "custom", percentComplete: 0, label: "Watched" };
  }
  return { kind: "custom", current: 0 };
}

export function estimatedFitMinutes(activity: Activity): number {
  const est = activity.estimatedSessionMinutes;
  if (est != null && Number.isFinite(est) && est > 0) return est;
  if (activity.category === "movies") return 120;
  if (activity.progress.kind === "anime") return 25;
  if (activity.progress.kind === "game") return 60;
  if (activity.progress.kind === "gunpla") return 45;
  return 30;
}

/**
 * Parse a typed number. Empty, negative or non-numeric input gives undefined
 * so NaN never reaches the library.
 */
export function parseNumberInput(
  raw: string,
  opts: { integer?: boolean; max?: number } = {},
): number | undefined {
  const trimmed = raw.trim().replace(",", ".");
  if (!trimmed) return undefined;
  const n = Number(trimmed);
  if (!Number.isFinite(n) || n < 0) return undefined;
  const value = opts.integer ? Math.round(n) : Math.round(n * 10) / 10;
  return opts.max != null ? Math.min(value, opts.max) : value;
}

export function createId(prefix = "id"): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}`;
}
