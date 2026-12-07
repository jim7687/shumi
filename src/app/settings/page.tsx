"use client";

import { useRef } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useShumiStore } from "@/lib/store";
import type { ShumiData } from "@/lib/types";

export default function SettingsPage() {
  const hydrated = useShumiStore((s) => s.hydrated);
  const settings = useShumiStore((s) => s.settings);
  const updateSettings = useShumiStore((s) => s.updateSettings);
  const exportData = useShumiStore((s) => s.exportData);
  const importData = useShumiStore((s) => s.importData);
  const resetToSeed = useShumiStore((s) => s.resetToSeed);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!hydrated) {
    return <div className="h-40 animate-pulse rounded-2xl bg-white/5" />;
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
    <div className="space-y-8">
      <header>
        <h1 className="font-[family-name:var(--font-display)] text-3xl tracking-tight">
          More
        </h1>
        <p className="mt-1 text-sm text-white/50">
          Soft limits, backups, and install tips for your phone.
        </p>
      </header>

      <section className="space-y-4 rounded-2xl border border-white/8 bg-white/[0.03] p-4">
        <h2 className="font-medium">Soft awareness</h2>
        <p className="text-sm text-white/50">
          shumi never blocks you. When you activate past this comfort number, it
          just asks if you want to pause something else.
        </p>
        <div className="space-y-1.5">
          <Label htmlFor="cap">Comfortable active count</Label>
          <Input
            id="cap"
            inputMode="numeric"
            className="max-w-[8rem] border-white/10 bg-white/5"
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
        <label className="flex items-center gap-2 text-sm text-white/70">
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
            className="size-4 rounded border-white/20 bg-white/10"
          />
          Gently warn when activating past the comfort count
        </label>
      </section>

      <section className="space-y-3 rounded-2xl border border-white/8 bg-white/[0.03] p-4">
        <h2 className="font-medium">Backup</h2>
        <p className="text-sm text-white/50">
          Data lives in this browser (local-first). Export regularly if you
          switch devices.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            className="bg-[oklch(0.72_0.12_185)] text-[oklch(0.16_0.03_210)]"
            onClick={downloadBackup}
          >
            Export JSON
          </Button>
          <Button
            variant="outline"
            className="border-white/15"
            onClick={() => fileRef.current?.click()}
          >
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
      </section>

      <section className="space-y-3 rounded-2xl border border-white/8 bg-white/[0.03] p-4">
        <h2 className="font-medium">Install on iPhone</h2>
        <ol className="list-decimal space-y-1 pl-5 text-sm text-white/55">
          <li>Open shumi in Safari.</li>
          <li>Tap Share → Add to Home Screen.</li>
          <li>Open it from the icon — it runs like an app (PWA).</li>
        </ol>
        <p className="text-xs text-white/40">
          No Apple Developer account needed. Data stays on the device/browser
          profile you installed from.
        </p>
      </section>

      <section className="space-y-3 rounded-2xl border border-white/8 bg-white/[0.03] p-4">
        <h2 className="font-medium">Intro</h2>
        <p className="text-sm text-white/50">
          Replay the short first-run walkthrough anytime.
        </p>
        <Button
          variant="outline"
          className="border-white/15"
          onClick={() => {
            updateSettings({ onboardingCompleted: false });
            toast.message("Intro will show next");
          }}
        >
          Replay intro
        </Button>
      </section>

      <section className="space-y-3 rounded-2xl border border-white/8 bg-white/[0.03] p-4">
        <h2 className="font-medium text-white/80">Reset demo data</h2>
        <p className="text-sm text-white/45">
          Restores the starter library (Lost Judgment, P3R, Zeta Gundam, etc.).
          This replaces your current local data.
        </p>
        <Button
          variant="outline"
          className="border-white/15 text-white/70"
          onClick={() => {
            if (confirm("Replace your library with the demo seed?")) {
              resetToSeed();
              toast.message("Demo library restored");
            }
          }}
        >
          Reset to seed
        </Button>
      </section>
    </div>
  );
}
