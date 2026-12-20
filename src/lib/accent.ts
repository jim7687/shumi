/** Default brand / accent color (Hatsune Miku teal). */
export const DEFAULT_ACCENT = "#39C5BB";

export const ACCENT_PRESETS: { hex: string; label: string }[] = [
  { hex: "#39C5BB", label: "Miku" },
  { hex: "#3B82F6", label: "Blue" },
  { hex: "#8B5CF6", label: "Violet" },
  { hex: "#EF4444", label: "Red" },
  { hex: "#F59E0B", label: "Amber" },
  { hex: "#22C55E", label: "Green" },
  { hex: "#EC4899", label: "Pink" },
  { hex: "#64748B", label: "Slate" },
];

const HEX_RE = /^#([0-9a-fA-F]{6})$/;

export function normalizeAccent(hex: string | undefined | null): string {
  if (!hex) return DEFAULT_ACCENT;
  const trimmed = hex.trim();
  if (HEX_RE.test(trimmed)) return trimmed.toUpperCase();
  if (/^[0-9a-fA-F]{6}$/.test(trimmed)) return `#${trimmed.toUpperCase()}`;
  return DEFAULT_ACCENT;
}

export function isValidAccent(hex: string): boolean {
  return HEX_RE.test(hex.trim()) || /^[0-9a-fA-F]{6}$/.test(hex.trim());
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const n = normalizeAccent(hex).slice(1);
  if (n.length !== 6) return null;
  return {
    r: Number.parseInt(n.slice(0, 2), 16),
    g: Number.parseInt(n.slice(2, 4), 16),
    b: Number.parseInt(n.slice(4, 6), 16),
  };
}

/** WCAG-ish relative luminance for picking readable button text. */
function luminance(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0.5;
  const lin = [rgb.r, rgb.g, rgb.b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lin[0]! + 0.7152 * lin[1]! + 0.0722 * lin[2]!;
}

const DARK_TEXT = "#0B1A1C";
const LIGHT_TEXT = "#F7FBFB";

function contrastRatio(a: number, b: number): number {
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function rgbToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b]
    .map((c) => Math.round(c).toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase()}`;
}

/** Mix `hex` toward `toward` (0–1) in sRGB. */
function mix(hex: string, toward: string, amount: number): string {
  const a = hexToRgb(hex)!;
  const b = hexToRgb(toward)!;
  return rgbToHex(
    a.r + (b.r - a.r) * amount,
    a.g + (b.g - a.g) * amount,
    a.b + (b.b - a.b) * amount,
  );
}

/**
 * The accent as text, icons and focus rings: darkened on light surfaces (or
 * lightened on dark ones) just enough to reach 4.5:1, so it stays the brand
 * hue but can be read. Fills keep the raw accent.
 */
export function accentInk(hex: string, isDark: boolean): string {
  const accent = normalizeAccent(hex);
  // Worst-case surfaces: white cards in light mode, raised cards in dark.
  const surface = isDark ? "#2A2B31" : "#FFFFFF";
  const toward = isDark ? "#FFFFFF" : "#000000";
  const target = luminance(surface);
  for (let step = 0; step <= 20; step++) {
    const candidate = mix(accent, toward, step * 0.05);
    if (contrastRatio(luminance(candidate), target) >= 4.6) return candidate;
  }
  return isDark ? LIGHT_TEXT : DARK_TEXT;
}

/** Text colour for accent-filled surfaces: whichever reads better (WCAG). */
export function accentForeground(hex: string): string {
  const bg = luminance(hex);
  return contrastRatio(bg, luminance(DARK_TEXT)) >=
    contrastRatio(bg, luminance(LIGHT_TEXT))
    ? DARK_TEXT
    : LIGHT_TEXT;
}

/** Push accent into CSS variables used across the app. */
export function applyAccentColor(hex: string | undefined | null): string {
  const accent = normalizeAccent(hex);
  if (typeof document === "undefined") return accent;

  const root = document.documentElement;
  const fg = accentForeground(accent);
  const isDark = root.classList.contains("dark");
  const ink = accentInk(accent, isDark);

  root.style.setProperty("--primary", accent);
  root.style.setProperty("--primary-foreground", fg);
  root.style.setProperty("--primary-ink", ink);
  // Focus rings must stand out from the surface (3:1+), so use the ink.
  root.style.setProperty("--ring", ink);
  root.style.setProperty("--chart-1", accent);
  root.style.setProperty("--sidebar-primary", accent);
  root.style.setProperty("--sidebar-primary-foreground", fg);
  root.style.setProperty("--sidebar-ring", ink);
  root.style.setProperty("--shumi-brand", accent);

  // The page is flat, so the installed app's status/home bars match it.
  // A soft wash of the accent at the top of every screen: the app's colour,
  // not a gradient effect. The edge is its opaque twin for theme-color.
  const washPct = isDark ? "14%" : "18%";
  root.style.setProperty(
    "--shumi-wash",
    `color-mix(in oklab, ${accent} ${washPct}, transparent)`,
  );
  root.style.setProperty(
    "--shumi-edge",
    `color-mix(in oklab, ${accent} ${washPct}, var(--background))`,
  );
  root.style.setProperty(
    "--accent",
    `color-mix(in oklab, ${accent} ${isDark ? "16%" : "10%"}, var(--background))`,
  );
  root.style.setProperty(
    "--accent-foreground",
    isDark ? "#F7FBFB" : "#0B1A1C",
  );
  root.style.setProperty(
    "--sidebar-accent",
    `color-mix(in oklab, ${accent} ${isDark ? "16%" : "10%"}, var(--sidebar))`,
  );
  root.style.setProperty(
    "--sidebar-accent-foreground",
    isDark ? "#F7FBFB" : "#0B1A1C",
  );
  root.dataset.accent = accent;

  return accent;
}
