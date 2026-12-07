import type { ShumiData } from "./types";

/** Fresh install: empty library, sensible defaults. */
export const EMPTY_DATA: ShumiData = {
  version: 1,
  settings: {
    softLimits: {
      softActiveCap: 4,
      warnOnNewWhileActive: true,
    },
    customCategories: [],
    onboardingCompleted: false,
    theme: "auto",
    accentColor: "#39C5BB",
  },
  sessions: [],
  activities: [],
};
