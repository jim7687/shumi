"use client";

import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";
import { useEffect } from "react";
import { applyAccentColor, DEFAULT_ACCENT } from "@/lib/accent";
import { useShumiStore } from "@/lib/store";
import type { ThemePreference } from "@/lib/types";

const THEME_COLOR = {
  light: "#f5f8fa",
  dark: "#0f1c22",
} as const;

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

function ThemeBridge() {
  const { setTheme, resolvedTheme } = useTheme();
  const theme = useShumiStore((s) => s.settings.theme);
  const accentColor = useShumiStore((s) => s.settings.accentColor);
  const hydrated = useShumiStore((s) => s.hydrated);

  useEffect(() => {
    if (!hydrated) return;
    setTheme(preferenceToNext(theme));
  }, [hydrated, theme, setTheme]);

  useEffect(() => {
    if (!hydrated) return;
    syncThemeColor(theme);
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
