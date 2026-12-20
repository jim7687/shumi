"use client";

import { PageHeader } from "@/components/page-header";
import { useRef, useState } from "react";
import { Monitor, Moon, RotateCcw, Sun } from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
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
import { isValidBackup, useShumiStore } from "@/lib/store";
import type { ThemePreference } from "@/lib/types";
import { APP_NAME, APP_VERSION } from "@/lib/version";
import { downloadBackup } from "@/lib/backup";
import { formatRelative } from "@/lib/format";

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

  async function onImport(file?: File | null) {
    if (!file) return;
    try {
      const text = await file.text();
      const json: unknown = JSON.parse(text);
      if (!isValidBackup(json)) {
        toast.error("That file isn’t a shumi backup");
        return;
      }
      const current = useShumiStore.getState().activities.length;
      const incoming = json.activities.length;
      if (
        current > 0 &&
        !confirm(
          `Replace your ${current} item${current === 1 ? "" : "s"} on this device with the ${incoming} item${incoming === 1 ? "" : "s"} in this backup? Export a backup first if you might want the current library back.`,
        )
      ) {
        return;
      }
      importData(json);
      toast.success("Library restored from backup");
    } catch {
      toast.error("Couldn’t read that backup file");
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader title="Settings" subtitle="Look, limits and backups." />

      <div className="space-y-8">
        <SettingsPanel
          value="appearance"
          title="Appearance"
          description="Theme and accent color."
        >
          <div
            role="radiogroup"
            aria-label="Theme"
            className="grid grid-cols-3 gap-1.5 sm:max-w-sm"
          >
            {THEME_OPTIONS.map(({ id, label, icon: Icon }) => {
              const selected = theme === id;
              return (
                <Button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  variant={selected ? "default" : "outline"}
                  className="w-full px-2"
                  onClick={() => updateSettings({ theme: id })}
                >
                  <Icon />
                  {label}
                </Button>
              );
            })}
          </div>

          <div className="space-y-3 pt-2">
            <div>
              <h3 className="text-sm font-medium">Accent color</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Buttons and highlights. Text uses a darker shade when needed so
                it stays readable.
              </p>
            </div>

            <div
              role="radiogroup"
              aria-label="Accent presets"
              className="grid grid-cols-8 justify-items-center sm:flex sm:gap-3"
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
                      "size-8 rounded-full border-2 transition sm:size-9",
                      selected
                        ? "border-foreground"
                        : "border-transparent ring-1 ring-border hover:ring-foreground/40",
                    )}
                    style={{ backgroundColor: hex }}
                  >
                    <span className="sr-only">{label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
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
                className="w-32 min-w-0 font-mono text-sm uppercase"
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
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-foreground">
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
          description={
            settings.lastBackupAt
              ? `Last backup ${formatRelative(settings.lastBackupAt)}.`
              : "Not backed up yet. Your library lives only in this browser."
          }
        >
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button className="w-full sm:w-auto" onClick={downloadBackup}>
              Export JSON
            </Button>
            <Button
              variant="outline"
              className="w-full sm:w-auto"
              onClick={() => fileRef.current?.click()}
            >
              Import JSON
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                void onImport(e.target.files?.[0]);
                // Reset so choosing the same file again still triggers onChange.
                e.target.value = "";
              }}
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
          value="about"
          title={`${APP_NAME} ${APP_VERSION}`}
          description="Check for a newer version of the app."
        >
          <CheckUpdateButton
            extra={
              <Button
                variant="outline"
                className="w-full sm:w-auto"
                onClick={() => {
                  updateSettings({ onboardingCompleted: false });
                }}
              >
                Show the intro again
              </Button>
            }
          />
        </SettingsPanel>
      </div>

      <section
        aria-labelledby="danger-zone"
        className="space-y-3"
      >
        <div className="space-y-0.5">
          <h2 id="danger-zone" className="text-base font-semibold text-foreground">
            Clear library
          </h2>
          <p className="text-sm text-muted-foreground">
            Deletes every item and session on this device. It can’t be undone,
            so export a backup first.
          </p>
        </div>
        <div className="shumi-panel p-4">
          <Button
            variant="destructive"
            className="w-full sm:w-auto"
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
        </div>
      </section>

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
    <section
      aria-labelledby={`settings-${value}`}
      className="space-y-3"
    >
      <div className="space-y-0.5">
        <h2
          id={`settings-${value}`}
          className="text-base font-semibold text-foreground"
        >
          {title}
        </h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <div className="shumi-panel space-y-4 p-4">{children}</div>
    </section>
  );
}
