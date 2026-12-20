"use client";

import { toast } from "sonner";
import { useShumiStore } from "./store";
import type { Activity, ShumiSettings } from "./types";

const DAY = 24 * 60 * 60 * 1000;

/** Download the whole library as JSON and remember when it happened. */
export function downloadBackup(): void {
  const { exportData, updateSettings } = useShumiStore.getState();
  const data = exportData();
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `shumi-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  updateSettings({ lastBackupAt: new Date().toISOString() });
  toast.success("Backup downloaded");
}

/**
 * Nudge when the library only lives in this browser: never backed up and the
 * oldest item is 2+ weeks old, or the last backup is 30+ days old.
 */
export function backupIsDue(
  activities: Activity[],
  settings: ShumiSettings,
  now: number,
): boolean {
  if (activities.length === 0) return false;
  if (settings.backupSnoozedUntil && Date.parse(settings.backupSnoozedUntil) > now) {
    return false;
  }
  if (settings.lastBackupAt) {
    return now - Date.parse(settings.lastBackupAt) > 30 * DAY;
  }
  const oldest = Math.min(...activities.map((a) => Date.parse(a.dateAdded)));
  return now - oldest > 14 * DAY;
}
