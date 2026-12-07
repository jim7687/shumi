"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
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
            return { ...a, status, dateStarted: started };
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
            if (progress.kind === "game" && minutes) {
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
            if (enjoyment) {
              next = { ...next, interest: enjoyment };
            }
            session.progressSnapshot = summarizeProgress(next.progress);
            return next;
          });
          return {
            activities,
            sessions: [session, ...s.sessions].slice(0, 200),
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
        if (!data || data.version !== 1 || !Array.isArray(data.activities)) {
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
