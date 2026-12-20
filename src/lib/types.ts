export const BUILTIN_CATEGORIES = [
  "anime",
  "tv-shows",
  "movies",
  "video-games",
  "gunpla",
  "other",
] as const;

export type BuiltinCategory = (typeof BUILTIN_CATEGORIES)[number];
export type CategoryId = BuiltinCategory | (string & {});

export const STATUSES = [
  "active",
  "up-next",
  "on-hold",
  "wishlist",
  "completed",
  "let-go",
] as const;

export type Status = (typeof STATUSES)[number];

export type InterestLevel = 1 | 2 | 3 | 4 | 5;

export type AnimeProgress = {
  kind: "anime";
  currentEpisode: number;
  totalEpisodes?: number;
  season?: number;
  notes?: string;
};

export type GameProgress = {
  kind: "game";
  hoursPlayed: number;
  percentComplete?: number;
  location?: string;
  notes?: string;
};

export type GunplaProgress = {
  kind: "gunpla";
  stage: "wishlist" | "boxed" | "building" | "painting" | "detailing" | "finished";
  kitGrade?: string;
  notes?: string;
};

export type CustomProgress = {
  kind: "custom";
  percentComplete?: number;
  label?: string;
  current?: number;
  total?: number;
  notes?: string;
};

export type Progress =
  | AnimeProgress
  | GameProgress
  | GunplaProgress
  | CustomProgress;

export type Activity = {
  id: string;
  title: string;
  category: CategoryId;
  customCategoryLabel?: string;
  description?: string;
  coverUrl?: string;
  status: Status;
  interest: InterestLevel;
  priority: InterestLevel;
  progress: Progress;
  notes?: string;
  dateAdded: string;
  dateStarted?: string;
  lastActivityDate?: string;
  /** Set when the status becomes Completed. */
  dateCompleted?: string;
  totalMinutes: number;
  estimatedSessionMinutes?: number;
  externalSource?: {
    provider: "anilist" | "wikipedia" | "manual";
    id?: string;
    url?: string;
  };
};

export type SessionLog = {
  id: string;
  activityId: string;
  date: string;
  minutes?: number;
  enjoyment?: InterestLevel;
  wantToContinue?: boolean;
  note?: string;
  progressSnapshot?: string;
};

export type SoftLimits = {
  /** Ask before activating when this many items are already active. */
  softActiveCap: number;
  warnOnNewWhileActive: boolean;
};

/** Auto follows the OS; Light/Dark override it from Settings. */
export type ThemePreference = "auto" | "light" | "dark";

export type ShumiSettings = {
  softLimits: SoftLimits;
  customCategories: { id: string; label: string }[];
  /** When false/undefined, show the first-run intro once. */
  onboardingCompleted?: boolean;
  /** Appearance: follow system by default. */
  theme?: ThemePreference;
  /** Brand / accent hex, e.g. #39C5BB. */
  accentColor?: string;
  /** When Export JSON last ran on this device. */
  lastBackupAt?: string;
  /** Hide the Home backup reminder until this time. */
  backupSnoozedUntil?: string;
};

export type ShumiData = {
  version: 1;
  activities: Activity[];
  sessions: SessionLog[];
  settings: ShumiSettings;
};

export const STATUS_LABELS: Record<Status, string> = {
  active: "Active",
  "up-next": "Up next",
  "on-hold": "On hold",
  wishlist: "Wishlist",
  completed: "Completed",
  "let-go": "Dropped",
};

export const CATEGORY_LABELS: Record<BuiltinCategory, string> = {
  anime: "Anime",
  "tv-shows": "TV shows",
  movies: "Movies",
  "video-games": "Video games",
  gunpla: "Gunpla",
  other: "Other",
};

export const INTEREST_LABELS: Record<InterestLevel, string> = {
  1: "Low",
  2: "Mild",
  3: "Medium",
  4: "High",
  5: "Top",
};

export type TimeBudget =
  | "micro"
  | "short"
  | "medium"
  | "long"
  | "deep";

export const TIME_BUDGETS: {
  id: TimeBudget;
  label: string;
  minMinutes: number;
  maxMinutes: number;
}[] = [
  { id: "micro", label: "5–15 min", minMinutes: 5, maxMinutes: 15 },
  { id: "short", label: "15–30 min", minMinutes: 15, maxMinutes: 30 },
  { id: "medium", label: "30–60 min", minMinutes: 30, maxMinutes: 60 },
  { id: "long", label: "1–2 hours", minMinutes: 60, maxMinutes: 120 },
  { id: "deep", label: "2+ hours", minMinutes: 120, maxMinutes: 999 },
];
