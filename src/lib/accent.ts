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

export function accentForeground(hex: string): string {
  return luminance(hex) > 0.45 ? "#0B1A1C" : "#F7FBFB";
}

/** Push accent into CSS variables used across the app. */
export function applyAccentColor(hex: string | undefined | null): string {
  const accent = normalizeAccent(hex);
  if (typeof document === "undefined") return accent;

  const root = document.documentElement;
  const fg = accentForeground(accent);
  const isDark = root.classList.contains("dark");

  root.style.setProperty("--primary", accent);
  root.style.setProperty("--primary-foreground", fg);
  root.style.setProperty("--ring", accent);
  root.style.setProperty("--chart-1", accent);
  root.style.setProperty("--sidebar-primary", accent);
  root.style.setProperty("--sidebar-primary-foreground", fg);
  root.style.setProperty("--sidebar-ring", accent);
  root.style.setProperty("--shumi-brand", accent);

  // Soft surfaces derived from the chosen accent (not a leftover cyan).
  const washPct = isDark ? "18%" : "22%";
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
