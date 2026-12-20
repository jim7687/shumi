"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Search, Upload, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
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
import { shrinkImageFile } from "@/lib/image";
import {
  BUILTIN_CATEGORIES,
  CATEGORY_LABELS,
  type CategoryId,
  type Status,
} from "@/lib/types";
import {
  lookupMedia,
  LookupUnavailableError,
  type LookupResult,
} from "@/lib/lookup";
import { useIsDesktop } from "@/lib/use-media-query";
import { useVisualViewportLayout } from "@/lib/use-visual-viewport";
import { cn } from "cn";

type Panel = "form" | "results";

const QUICK_ADD_EVENT = "shumi:quick-add";

/** Ask the Home Add button to open its sheet (used by the first-run screen). */
export function requestQuickAdd() {
  window.dispatchEvent(new Event(QUICK_ADD_EVENT));
}

export function QuickAddButton({
  defaultOpen,
  listenForRequests,
}: {
  defaultOpen?: boolean;
  /** Open on requestQuickAdd(). Set on one button only (Home). */
  listenForRequests?: boolean;
}) {
  const [open, setOpen] = useState(!!defaultOpen);
  useEffect(() => {
    if (!listenForRequests) return;
    const onRequest = () => setOpen(true);
    window.addEventListener(QUICK_ADD_EVENT, onRequest);
    return () => window.removeEventListener(QUICK_ADD_EVENT, onRequest);
  }, [listenForRequests]);
  const [session, setSession] = useState(0);
  const isDesktop = useIsDesktop();
  const viewport = useVisualViewportLayout();

  // Keep the mobile bottom sheet above the soft keyboard.
  const sheetStyle = (() => {
    if (isDesktop || !viewport || viewport.bottomOffset <= 0) return undefined;
    const height = Math.max(240, Math.round(viewport.height * 0.96));
    return {
      bottom: viewport.bottomOffset,
      maxHeight: height,
      height,
    };
  })();

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next) setSession((n) => n + 1);
  }

  const trigger = (
    <Button
      size="default"
      className="gap-1.5"
      onClick={() => handleOpenChange(true)}
    >
      <Plus className="size-4" />
      Add
    </Button>
  );

  if (isDesktop) {
    return (
      <>
        {trigger}
        <Dialog open={open} onOpenChange={handleOpenChange}>
          <DialogContent
            showCloseButton={false}
            className="grid h-[min(92dvh,48rem)] max-h-[min(92dvh,48rem)] w-full max-w-[calc(100%-2rem)] grid-rows-[minmax(0,1fr)] gap-0 overflow-hidden rounded-lg bg-popover p-0 sm:max-w-md"
          >
            <QuickAddForm
              key={session}
              onDone={() => handleOpenChange(false)}
              titleAs="dialog"
            />
          </DialogContent>
        </Dialog>
      </>
    );
  }

  return (
    <>
      {trigger}
      <Sheet open={open} onOpenChange={handleOpenChange}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          style={sheetStyle}
          className={cn(
            "gap-0 overflow-hidden rounded-t-xl bg-popover p-0",
            "max-h-[min(92dvh,100%)]",
          )}
        >
          <div className="flex max-h-[inherit] min-h-0 flex-1 flex-col overflow-hidden">
            <QuickAddForm
              key={session}
              onDone={() => handleOpenChange(false)}
              titleAs="sheet"
            />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

function QuickAddForm({
  onDone,
  titleAs,
}: {
  onDone: () => void;
  titleAs: "dialog" | "sheet";
}) {
  const addActivity = useShumiStore((s) => s.addActivity);
  const setStatus = useShumiStore((s) => s.setStatus);
  const activeCount = useShumiStore((s) => s.activeCount);
  const settings = useShumiStore((s) => s.settings);
  const addCustomCategory = useShumiStore((s) => s.addCustomCategory);

  const [panel, setPanel] = useState<Panel>("form");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<CategoryId>(readLastCategory);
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
  const [looking, setLooking] = useState(false);
  const [results, setResults] = useState<LookupResult[]>([]);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [pendingActive, setPendingActive] = useState<string | null>(null);
  const [newCat, setNewCat] = useState("");
  const [showNewCat, setShowNewCat] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);

  const categories = useMemo(() => {
    return [
      ...BUILTIN_CATEGORIES.map((id) => ({
        id,
        label: CATEGORY_LABELS[id],
      })),
      ...settings.customCategories,
    ];
  }, [settings.customCategories]);

  const lookupQ = title;
  const lookupReady = lookupQ.trim().length >= 2;

  const resultsSubtitle = looking
    ? `Searching for “${lookupQ.trim()}”…`
    : lookupError
      ? "Search unavailable"
      : results.length > 0
      ? `${results.length} match${results.length === 1 ? "" : "es"}`
      : `No matches for “${lookupQ.trim()}”`;

  async function runSearch() {
    const q = lookupQ.trim();
    if (q.length < 2) {
      toast.message("Type at least 2 characters");
      return;
    }
    titleRef.current?.blur();
    setResults([]);
    setLookupError(null);
    setPanel("results");
    setLooking(true);
    try {
      const next = await lookupMedia(q, category);
      setResults(next);
    } catch (e) {
      setLookupError(
        e instanceof LookupUnavailableError
          ? typeof navigator !== "undefined" && navigator.onLine === false
            ? "You’re offline, so shumi can’t look up covers right now."
            : "Couldn’t reach the cover search. It may be down for a moment."
          : e instanceof Error
            ? e.message
            : "The search didn’t work.",
      );
    } finally {
      setLooking(false);
    }
  }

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
    setPanel("form");
    toast.success("Details filled in. Change anything you like.");
  }

  async function onFile(file?: File | null) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Pick an image file");
      return;
    }
    try {
      // Stored inside the library, so keep it small (~30–60 KB).
      const dataUrl = await shrinkImageFile(file);
      setCoverUrl(dataUrl);
      setCoverFallbacks(undefined);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn’t use that image");
    }
  }

  function save(status: Status) {
    if (!title.trim()) {
      toast.error("Add a title to save it.");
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

  function createCategory() {
    const label = newCat.trim();
    if (!label) return;
    const id = addCustomCategory(label);
    setCategoryAndRemember(id);
    setCustomLabel(label);
    setNewCat("");
    setShowNewCat(false);
    toast.success("Category added");
  }

  function setCategoryAndRemember(next: CategoryId) {
    setCategory(next);
    writeLastCategory(next);
  }

  function onChromeClose() {
    if (panel === "results") {
      if (looking) return;
      setPanel("form");
      return;
    }
    onDone();
  }

  const heading =
    panel === "results" ? "Results" : "Add something new";
  const chromeDescription =
    panel === "results"
      ? resultsSubtitle
      : "Type a title, then Find details or save it.";

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative shrink-0 border-b border-border px-4 py-3.5 pr-14">
        {titleAs === "dialog" ? (
          <DialogHeader className="gap-1 text-left">
            <DialogTitle className="font-[family-name:var(--font-display)] text-xl">
              {heading}
            </DialogTitle>
            <DialogDescription
              className={
                panel === "results" ? "text-foreground/50" : "sr-only"
              }
            >
              {chromeDescription}
            </DialogDescription>
          </DialogHeader>
        ) : (
          <SheetHeader className="gap-1 p-0 text-left">
            <SheetTitle className="font-[family-name:var(--font-display)] text-xl">
              {heading}
            </SheetTitle>
            <SheetDescription
              className={
                panel === "results" ? "text-foreground/50" : "sr-only"
              }
            >
              {chromeDescription}
            </SheetDescription>
          </SheetHeader>
        )}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="absolute top-2 right-2 size-11"
          aria-label={panel === "results" ? "Back to form" : "Close"}
          disabled={panel === "results" && looking}
          onClick={onChromeClose}
        >
          <X className="size-5" />
        </Button>
      </div>

      {panel === "results" ? (
        <div className="flex min-h-[min(60dvh,28rem)] flex-1 flex-col overflow-y-auto overscroll-contain md:min-h-0">
          {looking ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 py-16 text-muted-foreground">
              <Loader2 className="size-6 animate-spin" />
              <p className="text-sm">Looking things up…</p>
            </div>
          ) : lookupError ? (
            <div
              role="alert"
              className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center"
            >
              <p className="text-sm text-foreground">{lookupError}</p>
              <div className="flex flex-wrap justify-center gap-2">
                <Button type="button" onClick={() => void runSearch()}>
                  Try again
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPanel("form")}
                >
                  Save without details
                </Button>
              </div>
            </div>
          ) : results.length === 0 ? (
            <p className="flex flex-1 items-center justify-center px-4 py-16 text-center text-sm text-muted-foreground">
              No matches. Try another title, or save it as is.
            </p>
          ) : (
            <ul className="space-y-0.5 px-2 py-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
              {results.map((r) => (
                <li key={`${r.provider}-${r.id}`}>
                  <button
                    type="button"
                    onClick={() => applyResult(r)}
                    className="flex min-h-14 w-full items-center gap-3 rounded-lg px-2.5 py-3 text-left hover:bg-foreground/8 active:bg-foreground/10"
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
      ) : (
        <>
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="shumi-add-category">Category</Label>
              <Select
                value={category}
                onValueChange={(v) => {
                  if (v === NEW_CATEGORY) {
                    setShowNewCat(true);
                    return;
                  }
                  setShowNewCat(false);
                  setCategoryAndRemember(v as CategoryId);
                }}
              >
                <SelectTrigger
                  id="shumi-add-category"
                  className="h-11 w-full text-base data-[size=default]:h-11 md:text-sm"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent
                  position="popper"
                  align="start"
                  className="w-[var(--radix-select-trigger-width)]"
                >
                  {categories.map((c) => (
                    <SelectItem
                      key={c.id}
                      value={c.id}
                      className="min-h-11 text-base md:min-h-8 md:text-sm"
                    >
                      {c.label}
                    </SelectItem>
                  ))}
                  <SelectItem
                    value={NEW_CATEGORY}
                    className="min-h-11 text-base text-primary-ink md:min-h-8 md:text-sm"
                  >
                    + New category…
                  </SelectItem>
                </SelectContent>
              </Select>
              {showNewCat && (
                <div className="flex gap-2">
                  <Input
                    autoFocus
                    aria-label="New category name"
                    value={newCat}
                    onChange={(e) => setNewCat(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        createCategory();
                      }
                    }}
                    placeholder="e.g. Board games"
                    className="h-11"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="touch"
                    className="shrink-0 border-foreground/15"
                    onClick={createCategory}
                  >
                    Add
                  </Button>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="shumi-add-title">Title</Label>
              <div className="flex gap-2">
                <Input
                  ref={titleRef}
                  id="shumi-add-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && lookupReady) {
                      e.preventDefault();
                      void runSearch();
                    }
                  }}
                  placeholder={
                    category === "video-games"
                      ? "e.g. Hades II"
                      : category === "anime"
                        ? "e.g. Frieren"
                        : "What is it called?"
                  }
                  enterKeyHint="search"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  className="h-11 min-w-0 flex-1"
                />
                <Button
                  type="button"
                  size="touch"
                  variant="secondary"
                  className="shrink-0 gap-1.5 px-3"
                  disabled={looking || !lookupReady}
                  onClick={() => void runSearch()}
                >
                  {looking ? (
                    <Loader2 className="size-5 animate-spin" />
                  ) : (
                    <Search className="size-5" />
                  )}
                  Find
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Find fills in the cover and details. You can also save just the
                title.
              </p>
            </div>

            <div className="flex items-end gap-4">
              <Cover
                src={coverUrl}
                fallbacks={coverFallbacks}
                title={title || "New"}
                category={category}
                size="lg"
              />
              <div className="min-w-0 flex-1 space-y-2">
                {estMinutes != null && (
                  <p className="text-xs text-muted-foreground">
                    Typical session ~{estMinutes}m
                    {episodes ? ` · ${episodes} eps` : ""}
                  </p>
                )}
                <label className="flex min-h-11 w-fit cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 text-sm text-foreground/70 hover:bg-foreground/8 focus-within:ring-2 focus-within:ring-ring">
                  <Upload className="size-4" />
                  {coverUrl ? "Replace cover" : "Upload cover"}
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => {
                      void onFile(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
            </div>

            <div className="flex flex-col gap-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <Button
                size="touch"
                className="w-full"
                onClick={() => save("wishlist")}
              >
                Save to wishlist
              </Button>
              <Button
                size="touch"
                variant="secondary"
                className="w-full bg-foreground/10"
                onClick={() => save("up-next")}
              >
                Up next
              </Button>
              <Button
                size="touch"
                variant="outline"
                className="w-full border-foreground/15"
                onClick={() => save("active")}
              >
                Start active
              </Button>
            </div>
          </div>
        </>
      )}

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

const LAST_CATEGORY_KEY = "shumi-last-add-category";
const NEW_CATEGORY = "__new__";

function readLastCategory(): CategoryId {
  if (typeof window === "undefined") return "video-games";
  try {
    const stored = window.localStorage.getItem(LAST_CATEGORY_KEY);
    if (stored) return stored as CategoryId;
  } catch {
    // ignore
  }
  // Default away from "Other" — raw Wikipedia ranks actors over titles.
  return "video-games";
}

function writeLastCategory(category: CategoryId) {
  try {
    window.localStorage.setItem(LAST_CATEGORY_KEY, category);
  } catch {
    // ignore
  }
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
