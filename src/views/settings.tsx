"use client";

import { useRef, useState } from "react";
import { Monitor, Moon, RotateCcw, Sun } from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CheckUpdateButton } from "@/components/update-banner";
import {
  InstallSettings,
  useInstallPanelMeta,
} from "@/components/install-prompt";
import {
  ACCENT_PRESETS,
  DEFAULT_ACCENT,
  isValidAccent,
  normalizeAccent,
} from "@/lib/accent";
import { useShumiStore } from "@/lib/store";
import type { ShumiData, ThemePreference } from "@/lib/types";
import { APP_NAME, APP_VERSION } from "@/lib/version";

const THEME_OPTIONS: {
  id: ThemePreference;
  label: string;
  icon: typeof Sun;
}[] = [
  { id: "auto", label: "Auto", icon: Monitor },
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
];

export function SettingsView() {
  const settings = useShumiStore((s) => s.settings);
  const updateSettings = useShumiStore((s) => s.updateSettings);
  const exportData = useShumiStore((s) => s.exportData);
  const importData = useShumiStore((s) => s.importData);
  const clearLibrary = useShumiStore((s) => s.clearLibrary);
  const fileRef = useRef<HTMLInputElement>(null);
  const installMeta = useInstallPanelMeta();
  const theme = settings.theme ?? "auto";
  const accent = normalizeAccent(settings.accentColor);
  const [hexDraft, setHexDraft] = useState<string | null>(null);
  const hexValue = hexDraft ?? accent;

  function setAccent(next: string) {
    const normalized = normalizeAccent(next);
    setHexDraft(null);
    updateSettings({ accentColor: normalized });
  }

  function downloadBackup() {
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
    toast.success("Backup downloaded");
  }

  async function onImport(file?: File | null) {
    if (!file) return;
    try {
      const text = await file.text();
      const json = JSON.parse(text) as ShumiData;
      importData(json);
      toast.success("Library restored from backup");
    } catch {
      toast.error("Couldn’t read that backup file");
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-[family-name:var(--font-display)] text-3xl tracking-tight">
          Settings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Appearance, limits, backups, and install options.
        </p>
      </header>

      <Accordion
        type="multiple"
        defaultValue={["appearance"]}
        className="gap-3"
      >
        <SettingsPanel
          value="appearance"
          title="Appearance"
          description="Theme and accent color."
        >
          <div
            role="radiogroup"
            aria-label="Theme"
            className="grid grid-cols-3 gap-2"
          >
            {THEME_OPTIONS.map(({ id, label, icon: Icon }) => {
              const selected = theme === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => updateSettings({ theme: id })}
                  className={cn(
                    "shumi-chip flex flex-col items-center gap-1.5 border px-3 py-3 text-sm",
                    selected
                      ? "border-primary/35 bg-primary/10 text-foreground"
                      : "border-border/80 bg-background/50 text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon
                    className="size-4"
                    strokeWidth={selected ? 2.25 : 1.75}
                  />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-3 border-t border-border/70 pt-4">
            <div>
              <h3 className="text-sm font-medium">Accent color</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Used for buttons, highlights, and brand accents. Default is{" "}
                {DEFAULT_ACCENT}.
              </p>
            </div>

            <div
              role="radiogroup"
              aria-label="Accent presets"
              className="flex flex-wrap gap-2"
            >
              {ACCENT_PRESETS.map(({ hex, label }) => {
                const selected = accent.toUpperCase() === hex.toUpperCase();
                return (
                  <button
                    key={hex}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    title={label}
                    onClick={() => setAccent(hex)}
                    className={cn(
                      "size-8 rounded-full border-2 transition",
                      selected
                        ? "border-foreground scale-105"
                        : "border-transparent ring-1 ring-border hover:scale-105",
                    )}
                    style={{ backgroundColor: hex }}
                  >
                    <span className="sr-only">{label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="relative size-10 shrink-0 overflow-hidden rounded-lg border border-border">
                <span className="sr-only">Pick accent color</span>
                <input
                  type="color"
                  value={accent}
                  onChange={(e) => setAccent(e.target.value)}
                  className="absolute inset-0 size-[150%] -translate-x-1/4 -translate-y-1/4 cursor-pointer border-0 bg-transparent p-0"
                />
              </label>
              <Input
                value={hexValue}
                onChange={(e) => {
                  const next = e.target.value;
                  setHexDraft(next);
                  if (isValidAccent(next)) {
                    updateSettings({ accentColor: normalizeAccent(next) });
                    setHexDraft(null);
                  }
                }}
                onBlur={() => {
                  if (hexDraft !== null && !isValidAccent(hexDraft)) {
                    setHexDraft(null);
                  }
                }}
                spellCheck={false}
                className="max-w-[9.5rem] font-mono text-sm uppercase"
                aria-label="Accent hex color"
              />
              {accent.toUpperCase() !== DEFAULT_ACCENT && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 text-muted-foreground"
                  onClick={() => setAccent(DEFAULT_ACCENT)}
                >
                  <RotateCcw className="size-3.5" />
                  Reset
                </Button>
              )}
            </div>
          </div>
        </SettingsPanel>

        <SettingsPanel
          value="limits"
          title="Active limit"
          description="Soft cap before shumi asks what to put on hold."
        >
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="cap">Max active items</Label>
              <Input
                id="cap"
                inputMode="numeric"
                className="max-w-[8rem] bg-background"
                value={settings.softLimits.softActiveCap}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  if (!Number.isFinite(n) || n < 1) return;
                  updateSettings({
                    softLimits: {
                      ...settings.softLimits,
                      softActiveCap: Math.min(20, Math.round(n)),
                    },
                  });
                }}
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <input
                type="checkbox"
                checked={settings.softLimits.warnOnNewWhileActive}
                onChange={(e) =>
                  updateSettings({
                    softLimits: {
                      ...settings.softLimits,
                      warnOnNewWhileActive: e.target.checked,
                    },
                  })
                }
                className="size-4 rounded border-border"
              />
              Confirm when activating past the limit
            </label>
          </div>
        </SettingsPanel>

        <SettingsPanel
          value="backup"
          title="Backup"
          description="Export or restore this browser’s library."
        >
          <div className="flex flex-wrap gap-2">
            <Button onClick={downloadBackup}>Export JSON</Button>
            <Button variant="outline" onClick={() => fileRef.current?.click()}>
              Import JSON
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => onImport(e.target.files?.[0])}
            />
          </div>
        </SettingsPanel>

        <SettingsPanel
          value="install"
          title={installMeta.title}
          description={installMeta.description}
        >
          <InstallSettings />
        </SettingsPanel>

        <SettingsPanel
          value="updates"
          title="Updates"
          description="Check for a newer build when installed from production."
        >
          <CheckUpdateButton />
        </SettingsPanel>

        <SettingsPanel
          value="intro"
          title="Intro"
          description="Replay the short first-run walkthrough."
        >
          <Button
            variant="outline"
            onClick={() => {
              updateSettings({ onboardingCompleted: false });
            }}
          >
            Replay intro
          </Button>
        </SettingsPanel>

        <SettingsPanel
          value="clear"
          title="Clear library"
          description="Deletes every activity and session on this device."
        >
          <Button
            variant="outline"
            onClick={() => {
              if (
                confirm(
                  "Delete your whole library and session history on this device?",
                )
              ) {
                clearLibrary();
                toast.message("Library cleared");
              }
            }}
          >
            Clear everything
          </Button>
        </SettingsPanel>
      </Accordion>

      <p className="pb-2 text-center text-xs text-muted-foreground/80">
        {APP_NAME} {APP_VERSION}
      </p>
    </div>
  );
}

function SettingsPanel({
  value,
  title,
  description,
  children,
}: {
  value: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <AccordionItem
      value={value}
      className="shumi-panel overflow-hidden border-0 px-4"
    >
      <AccordionTrigger className="items-center gap-3 py-4 hover:no-underline">
        <span className="min-w-0 flex-1 space-y-0.5">
          <span className="block font-medium text-foreground">{title}</span>
          <span className="block text-sm font-normal text-muted-foreground">
            {description}
          </span>
        </span>
      </AccordionTrigger>
      <AccordionContent className="pb-4 pt-0">
        <div className="space-y-3 border-t border-border/70 pt-3">
          {children}
        </div>
      </AccordionContent>
    </AccordionItem>
  );
}
