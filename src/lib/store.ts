"use client";

import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { toast } from "sonner";
import { EMPTY_DATA } from "./seed";
import { createId, defaultProgressForCategory } from "./format";
import type {
  Activity,
  ShumiData,
  ShumiSettings,
  InterestLevel,
  Progress,
  SessionLog,
  Status,
} from "./types";

type NewActivityInput = {
  title: string;
  category: Activity["category"];
  customCategoryLabel?: string;
  coverUrl?: string;
  description?: string;
  status?: Status;
  interest?: InterestLevel;
  priority?: InterestLevel;
  progress?: Progress;
  estimatedSessionMinutes?: number;
  externalSource?: Activity["externalSource"];
  notes?: string;
};

type ShumiStore = {
  hydrated: boolean;
  activities: Activity[];
  sessions: SessionLog[];
  settings: ShumiSettings;
  setHydrated: (v: boolean) => void;
  addActivity: (input: NewActivityInput) => Activity;
  updateActivity: (id: string, patch: Partial<Activity>) => void;
  deleteActivity: (id: string) => void;
  /** Put back an item and its sessions removed by deleteActivity (Undo). */
  restoreActivity: (activity: Activity, sessions: SessionLog[]) => void;
  setStatus: (id: string, status: Status) => void;
  logSession: (input: {
    activityId: string;
    minutes?: number;
    enjoyment?: InterestLevel;
    wantToContinue?: boolean;
    note?: string;
    progressPatch?: Partial<Progress> & { kind?: Progress["kind"] };
  }) => void;
  updateSettings: (patch: Partial<ShumiSettings>) => void;
  addCustomCategory: (label: string) => string;
  exportData: () => ShumiData;
  importData: (data: ShumiData) => void;
  clearLibrary: () => void;
  activeCount: () => number;
};

function applyProgressPatch(
  current: Progress,
  patch?: Partial<Progress> & { kind?: Progress["kind"] },
): Progress {
  if (!patch) return current;
  if (patch.kind && patch.kind !== current.kind) {
    return { ...defaultProgressForCategory("other"), ...patch } as Progress;
  }
  return { ...current, ...patch } as Progress;
}

let lastSaveErrorAt = 0;

/**
 * localStorage that reports failed writes (e.g. quota full) instead of
 * throwing inside a store update and losing the change silently.
 */
const safeLocalStorage: StateStorage = {
  getItem: (name) => {
    try {
      return window.localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    try {
      window.localStorage.setItem(name, value);
    } catch {
      const now = Date.now();
      if (now - lastSaveErrorAt > 10_000) {
        lastSaveErrorAt = now;
        toast.error("Couldn’t save: browser storage is full", {
          description:
            "Export a backup in Settings, then remove large uploaded covers.",
          duration: 10_000,
        });
      }
    }
  },
  removeItem: (name) => {
    try {
      window.localStorage.removeItem(name);
    } catch {
      // ignore
    }
  },
};

export const useShumiStore = create<ShumiStore>()(
  persist(
    (set, get) => ({
      hydrated: false,
      activities: EMPTY_DATA.activities,
      sessions: EMPTY_DATA.sessions,
      settings: EMPTY_DATA.settings,

      setHydrated: (v) => set({ hydrated: v }),

      addActivity: (input) => {
        const now = new Date().toISOString();
        const status = input.status ?? "wishlist";
        const activity: Activity = {
          id: createId("act"),
          title: input.title.trim(),
          category: input.category,
          customCategoryLabel: input.customCategoryLabel,
          coverUrl: input.coverUrl,
          description: input.description,
          status,
          interest: input.interest ?? 3,
          priority: input.priority ?? 3,
          progress:
            input.progress ?? defaultProgressForCategory(input.category),
          notes: input.notes,
          dateAdded: now,
          dateStarted:
            status === "active" || status === "up-next" ? now : undefined,
          lastActivityDate: undefined,
          totalMinutes: 0,
          estimatedSessionMinutes: input.estimatedSessionMinutes,
          externalSource: input.externalSource,
        };
        set((s) => ({ activities: [activity, ...s.activities] }));
        return activity;
      },

      updateActivity: (id, patch) => {
        set((s) => ({
          activities: s.activities.map((a) =>
            a.id === id ? { ...a, ...patch, id: a.id } : a,
          ),
        }));
      },

      deleteActivity: (id) => {
        set((s) => ({
          activities: s.activities.filter((a) => a.id !== id),
          sessions: s.sessions.filter((ses) => ses.activityId !== id),
        }));
      },

      restoreActivity: (activity, sessions) => {
        set((s) => {
          if (s.activities.some((a) => a.id === activity.id)) return s;
          return {
            activities: [...s.activities, activity],
            sessions: [...s.sessions, ...sessions].sort((a, b) =>
              b.date.localeCompare(a.date),
            ),
          };
        });
      },

      setStatus: (id, status) => {
        const now = new Date().toISOString();
        set((s) => ({
          activities: s.activities.map((a) => {
            if (a.id !== id) return a;
            const started =
              !a.dateStarted &&
              (status === "active" || status === "up-next" || status === "on-hold")
                ? now
                : a.dateStarted;
            const completed =
              status === "completed"
                ? a.status === "completed"
                  ? a.dateCompleted ?? now
                  : now
                : a.dateCompleted;
            return { ...a, status, dateStarted: started, dateCompleted: completed };
          }),
        }));
      },

      logSession: ({
        activityId,
        minutes,
        enjoyment,
        wantToContinue,
        note,
        progressPatch,
      }) => {
        const now = new Date().toISOString();
        const session: SessionLog = {
          id: createId("ses"),
          activityId,
          date: now,
          minutes,
          enjoyment,
          wantToContinue,
          note,
        };

        set((s) => {
          const activities = s.activities.map((a) => {
            if (a.id !== activityId) return a;
            const progress = applyProgressPatch(a.progress, progressPatch);
            let next = {
              ...a,
              progress,
              lastActivityDate: now,
              totalMinutes: a.totalMinutes + (minutes ?? 0),
              status: a.status === "wishlist" || a.status === "up-next"
                ? ("active" as Status)
                : a.status,
              dateStarted: a.dateStarted ?? now,
            };
            // Add logged minutes to hours unless the log already set hours itself.
            const hoursSetByLog =
              progressPatch?.kind === "game" &&
              "hoursPlayed" in progressPatch &&
              progressPatch.hoursPlayed != null;
            if (progress.kind === "game" && minutes && !hoursSetByLog) {
              next = {
                ...next,
                progress: {
                  ...progress,
                  hoursPlayed:
                    Math.round(
                      ((progress.hoursPlayed ?? 0) + minutes / 60) * 10,
                    ) / 10,
                },
              };
            }
            // "How was it?" belongs to this session (kept on the log). The
            // item's Interest is the user's own setting and stays as set.
            session.progressSnapshot = summarizeProgress(next.progress);
            return next;
          });
          return {
            activities,
            // Keep every log: older history must never be dropped silently.
            sessions: [session, ...s.sessions],
          };
        });
      },

      updateSettings: (patch) => {
        set((s) => ({
          settings: {
            ...s.settings,
            ...patch,
            softLimits: {
              ...s.settings.softLimits,
              ...(patch.softLimits ?? {}),
            },
          },
        }));
      },

      addCustomCategory: (label) => {
        const id = createId("cat");
        set((s) => ({
          settings: {
            ...s.settings,
            customCategories: [
              ...s.settings.customCategories,
              { id, label: label.trim() },
            ],
          },
        }));
        return id;
      },

      exportData: () => {
        const s = get();
        return {
          version: 1,
          activities: s.activities,
          sessions: s.sessions,
          settings: s.settings,
        };
      },

      importData: (data) => {
        if (!isValidBackup(data)) {
          throw new Error("Invalid shumi backup file");
        }
        const incoming = data.settings ?? EMPTY_DATA.settings;
        set({
          activities: data.activities,
          sessions: data.sessions ?? [],
          settings: {
            ...EMPTY_DATA.settings,
            ...incoming,
            softLimits: {
              ...EMPTY_DATA.settings.softLimits,
              ...(incoming.softLimits ?? {}),
            },
            theme: incoming.theme ?? EMPTY_DATA.settings.theme,
            accentColor:
              incoming.accentColor ?? EMPTY_DATA.settings.accentColor,
          },
        });
      },

      clearLibrary: () => {
        set((s) => ({
          activities: [],
          sessions: [],
          settings: {
            ...s.settings,
            softLimits: s.settings.softLimits,
            customCategories: [],
            theme: s.settings.theme ?? "auto",
            accentColor: s.settings.accentColor ?? "#39C5BB",
          },
        }));
      },

      activeCount: () =>
        get().activities.filter((a) => a.status === "active").length,
    }),
    {
      // v2: empty default library (no personal demo seed)
      name: "shumi-hobby-data-v2",
      skipHydration: true,
      storage: createJSONStorage(() => safeLocalStorage),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
      partialize: (s) => ({
        activities: s.activities,
        sessions: s.sessions,
        settings: s.settings,
      }),
    },
  ),
);

function summarizeProgress(progress: Progress): string {
  if (progress.kind === "anime") {
    return `Ep ${progress.currentEpisode}${
      progress.totalEpisodes ? `/${progress.totalEpisodes}` : ""
    }`;
  }
  if (progress.kind === "game") {
    return `${progress.hoursPlayed}h played`;
  }
  if (progress.kind === "gunpla") {
    return progress.stage;
  }
  return progress.label
    ? `${progress.label}: ${progress.current ?? 0}`
    : "updated";
}

/** Minimal shape check so a bad file can't crash the views after import. */
export function isValidBackup(data: unknown): data is ShumiData {
  if (!data || typeof data !== "object") return false;
  const d = data as Partial<ShumiData>;
  if (d.version !== 1 || !Array.isArray(d.activities)) return false;
  if (d.sessions != null && !Array.isArray(d.sessions)) return false;
  return d.activities.every(
    (a) =>
      a &&
      typeof a === "object" &&
      typeof a.id === "string" &&
      typeof a.title === "string" &&
      typeof a.status === "string" &&
      typeof a.category === "string" &&
      a.progress != null &&
      typeof a.progress === "object" &&
      typeof a.dateAdded === "string",
  );
}
