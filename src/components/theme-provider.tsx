"use client";

import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";
import { useEffect, useRef } from "react";
import { applyAccentColor, DEFAULT_ACCENT } from "@/lib/accent";
import { useShumiStore } from "@/lib/store";
import type { ThemePreference } from "@/lib/types";

const THEME_COLOR = {
  light: "#f6f6f8",
  dark: "#1a1b20",
} as const;

function isIOS(): boolean {
  if (typeof navigator === "undefined") return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

function preferenceToNext(
  theme: ThemePreference | undefined,
): "light" | "dark" | "system" {
  if (theme === "light" || theme === "dark") return theme;
  return "system";
}

function syncThemeColor(preference: ThemePreference | undefined) {
  const theme = preference ?? "auto";
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
    meta.remove();
  }
  const add = (content: string, media?: string) => {
    const meta = document.createElement("meta");
    meta.name = "theme-color";
    meta.content = content;
    if (media) meta.media = media;
    document.head.append(meta);
  };
  if (theme === "auto") {
    add(THEME_COLOR.light, "(prefers-color-scheme: light)");
    add(THEME_COLOR.dark, "(prefers-color-scheme: dark)");
  } else {
    add(THEME_COLOR[theme]);
  }
}

/**
 * iOS 26+ keeps the first edge strip it samples; recreate them after a theme
 * change so the status / home bars pick up the new page colour (Kakitori).
 */
function refreshEdgeTints(first: boolean) {
  if (first || !isIOS()) return;
  for (const strip of document.querySelectorAll(".edge-tint")) strip.remove();
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      for (const strip of document.querySelectorAll(".edge-tint")) strip.remove();
      for (const edge of ["bottom", "top"] as const) {
        const strip = document.createElement("div");
        strip.className = `edge-tint edge-tint-${edge}`;
        strip.setAttribute("aria-hidden", "true");
        document.body.prepend(strip);
      }
    });
  });
}

function ThemeBridge() {
  const { setTheme, resolvedTheme } = useTheme();
  const theme = useShumiStore((s) => s.settings.theme);
  const accentColor = useShumiStore((s) => s.settings.accentColor);
  const hydrated = useShumiStore((s) => s.hydrated);
  const firstBars = useRef(true);
  const pending = useRef(0);

  useEffect(() => {
    if (!hydrated) return;
    setTheme(preferenceToNext(theme));
  }, [hydrated, theme, setTheme]);

  useEffect(() => {
    if (!hydrated) return;
    syncThemeColor(theme);
    const first = firstBars.current;
    firstBars.current = false;
    cancelAnimationFrame(pending.current);
    // Defer strip rebuild to the double-rAF inside refreshEdgeTints.
    pending.current = requestAnimationFrame(() => {
      refreshEdgeTints(first);
    });
    return () => cancelAnimationFrame(pending.current);
  }, [hydrated, theme, resolvedTheme]);

  useEffect(() => {
    applyAccentColor(accentColor ?? DEFAULT_ACCENT);
  }, [accentColor, hydrated, resolvedTheme]);

  return null;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      storageKey="shumi-theme"
      disableTransitionOnChange
    >
      <ThemeBridge />
      {children}
    </NextThemesProvider>
  );
}
