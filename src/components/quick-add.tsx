"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Search, Upload, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Cover } from "./cover";
import { SoftActivateDialog } from "./soft-activate";
import { useShumiStore } from "@/lib/store";
import {
  BUILTIN_CATEGORIES,
  CATEGORY_LABELS,
  type CategoryId,
  type Status,
} from "@/lib/types";
import { lookupMedia, type LookupResult } from "@/lib/lookup";

export function QuickAddButton({
  defaultOpen,
}: {
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(!!defaultOpen);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button size="default" className="gap-1.5">
          <Plus className="size-4" />
          Add
        </Button>
      </SheetTrigger>
      <SheetContent
        side="bottom"
        className="max-h-[92dvh] overflow-y-auto rounded-none bg-popover md:inset-y-0 md:right-0 md:left-auto md:h-full md:max-h-none md:w-full md:max-w-md md:rounded-none"
      >
        <SheetHeader>
          <SheetTitle className="font-[family-name:var(--font-display)] text-xl">
            Add something new
          </SheetTitle>
        </SheetHeader>
        <QuickAddForm onDone={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}

function QuickAddForm({ onDone }: { onDone: () => void }) {
  const addActivity = useShumiStore((s) => s.addActivity);
  const setStatus = useShumiStore((s) => s.setStatus);
  const activeCount = useShumiStore((s) => s.activeCount);
  const settings = useShumiStore((s) => s.settings);
  const addCustomCategory = useShumiStore((s) => s.addCustomCategory);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<CategoryId>("other");
  const [customLabel, setCustomLabel] = useState("");
  const [coverUrl, setCoverUrl] = useState<string | undefined>();
  const [coverFallbacks, setCoverFallbacks] = useState<string[] | undefined>();
  const [description, setDescription] = useState("");
  const [episodes, setEpisodes] = useState<number | undefined>();
  const [estMinutes, setEstMinutes] = useState<number | undefined>();
  const [external, setExternal] = useState<
    | { provider: "anilist" | "wikipedia" | "manual"; id?: string; url?: string }
    | undefined
  >();
  const [lookupQ, setLookupQ] = useState("");
  const [looking, setLooking] = useState(false);
  const [results, setResults] = useState<LookupResult[]>([]);
  const [pendingActive, setPendingActive] = useState<string | null>(null);
  const [newCat, setNewCat] = useState("");

  const categories = useMemo(() => {
    return [
      ...BUILTIN_CATEGORIES.map((id) => ({
        id,
        label: CATEGORY_LABELS[id],
      })),
      ...settings.customCategories,
    ];
  }, [settings.customCategories]);

  const lookupReady = lookupQ.trim().length >= 2;

  useEffect(() => {
    if (!lookupReady) return;
    const q = lookupQ.trim();
    const t = setTimeout(async () => {
      setLooking(true);
      try {
        const next = await lookupMedia(q, category);
        setResults(next);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Lookup failed");
      } finally {
        setLooking(false);
      }
    }, 450);
    return () => clearTimeout(t);
  }, [lookupQ, category, lookupReady]);

  const shownResults = lookupReady ? results : [];

  function applyResult(r: LookupResult) {
    setTitle(r.title);
    const all = [r.coverUrl, ...(r.coverFallbacks ?? [])].filter(
      (u): u is string => Boolean(u),
    );
    const library = all.find((u) => /library_600x900/.test(u));
    const wiki = all.find((u) => /wikimedia\.org|wikipedia/.test(u));
    // Portrait Steam art when available; Wikipedia box art is the durable fallback.
    const primary = library || wiki || r.coverUrl;
    setCoverUrl(primary);
    setCoverFallbacks(all.filter((u) => u !== primary));
    setDescription(r.description ?? "");
    setEpisodes(r.episodes);
    setEstMinutes(r.estimatedSessionMinutes);
    setExternal({
      provider:
        r.provider === "steam"
          ? "manual"
          : r.provider === "anilist"
            ? "anilist"
            : "wikipedia",
      id: r.id,
      url: r.url,
    });
    setResults([]);
    setLookupQ("");
    toast.success("Details filled — tweak anything you want");
  }

  function onFile(file?: File | null) {
    if (!file) return;
    if (file.size > 2_500_000) {
      toast.error("Keep covers under ~2.5MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setCoverUrl(String(reader.result));
      setCoverFallbacks(undefined);
    };
    reader.readAsDataURL(file);
  }

  function save(status: Status) {
    if (!title.trim()) {
      toast.error("Title is enough to start — add that at least");
      return;
    }

    const progress =
      category === "anime" || category === "tv-shows"
        ? {
            kind: "anime" as const,
            currentEpisode: 0,
            totalEpisodes: episodes,
          }
        : category === "video-games"
          ? { kind: "game" as const, hoursPlayed: 0 }
          : category === "gunpla"
            ? { kind: "gunpla" as const, stage: "wishlist" as const }
            : category === "movies"
              ? {
                  kind: "custom" as const,
                  percentComplete: 0,
                  label: "Watched",
                }
              : { kind: "custom" as const, current: 0 };

    const activity = addActivity({
      title,
      category,
      customCategoryLabel:
        category === "other" || !BUILTIN_CATEGORIES.includes(category as never)
          ? customLabel || undefined
          : undefined,
      coverUrl: pickStoredCover(coverUrl, coverFallbacks),
      description: description || undefined,
      status: status === "active" ? "wishlist" : status,
      progress,
      estimatedSessionMinutes: estMinutes,
      externalSource: external,
    });

    if (status === "active") {
      const cap = settings.softLimits.softActiveCap;
      if (
        settings.softLimits.warnOnNewWhileActive &&
        activeCount() >= cap
      ) {
        setPendingActive(activity.id);
        return;
      }
      setStatus(activity.id, "active");
    }

    toast.success(
      status === "wishlist"
        ? "Saved to wishlist"
        : status === "up-next"
          ? "Parked in Up next"
          : "Added",
    );
    onDone();
  }

  return (
    <div className="space-y-5 px-1 pb-6 pt-2">
      <div className="space-y-2">
        <Label>Find cover & details</Label>
        <div className="relative">
          <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-foreground/35" />
          <Input
            value={lookupQ}
            onChange={(e) => setLookupQ(e.target.value)}
            placeholder="Search the web…"
            className=" pl-9"
          />
          {looking && (
            <Loader2 className="absolute top-2.5 right-3 size-4 animate-spin text-foreground/50" />
          )}
        </div>
        {shownResults.length > 0 && (
          <ul className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-foreground/10 bg-background/20 p-1">
            {shownResults.map((r) => (
              <li key={`${r.provider}-${r.id}`}>
                <button
                  type="button"
                  onClick={() => applyResult(r)}
                  className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-foreground/8"
                >
                  <Cover
                    src={r.coverUrl}
                    fallbacks={r.coverFallbacks}
                    title={r.title}
                    category={category}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm">{r.title}</p>
                    <p className="truncate text-xs text-foreground/40">
                      {r.subtitle || r.provider}
                    </p>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex gap-4">
        <div className="space-y-2">
          <Cover
            src={coverUrl}
            fallbacks={coverFallbacks}
            title={title || "New"}
            category={category}
            size="lg"
          />
          <label className="flex cursor-pointer items-center justify-center gap-1 rounded-lg border  px-2 py-1.5 text-xs text-foreground/70 hover:bg-foreground/8">
            <Upload className="size-3.5" />
            Upload
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => onFile(e.target.files?.[0])}
            />
          </label>
        </div>
        <div className="min-w-0 flex-1 space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What did you find?"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Category</Label>
            <Select
              value={category}
              onValueChange={(v) => setCategory(v as CategoryId)}
            >
              <SelectTrigger className="w-full ">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div className="flex gap-2">
        <Input
          value={newCat}
          onChange={(e) => setNewCat(e.target.value)}
          placeholder="New custom category"
        />
        <Button
          type="button"
          variant="outline"
          className="shrink-0 border-foreground/15"
          onClick={() => {
            if (!newCat.trim()) return;
            const id = addCustomCategory(newCat.trim());
            setCategory(id);
            setCustomLabel(newCat.trim());
            setNewCat("");
            toast.success("Category added");
          }}
        >
          Add
        </Button>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          className="flex-1"
          onClick={() => save("wishlist")}
        >
          Save to wishlist
        </Button>
        <Button
          variant="secondary"
          className="flex-1 bg-foreground/10"
          onClick={() => save("up-next")}
        >
          Up next
        </Button>
        <Button
          variant="outline"
          className="flex-1 border-foreground/15"
          onClick={() => save("active")}
        >
          Start active
        </Button>
      </div>

      <SoftActivateDialog
        open={!!pendingActive}
        activityId={pendingActive}
        onClose={() => {
          setPendingActive(null);
          onDone();
        }}
      />
    </div>
  );
}

/** Persist a URL Cover can recover from after reload (Steam CDN or Wikimedia). */
function pickStoredCover(
  primary?: string,
  fallbacks?: string[],
): string | undefined {
  const all = [primary, ...(fallbacks ?? [])].filter(
    (u): u is string => Boolean(u),
  );
  if (all.length === 0) return undefined;
  const library = all.find((u) => /library_600x900/.test(u));
  if (library) return library;
  const wiki = all.find((u) => /wikimedia\.org|wikipedia/.test(u));
  return wiki || primary || all[0];
}
