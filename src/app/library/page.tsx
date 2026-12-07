"use client";

import { useMemo, useState } from "react";
import { ActivityCard } from "@/components/activity-card";
import { QuickAddButton } from "@/components/quick-add";
import { ClientOnly } from "@/components/client-only";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useShumiStore } from "@/lib/store";
import {
  BUILTIN_CATEGORIES,
  CATEGORY_LABELS,
  STATUSES,
  STATUS_LABELS,
  type CategoryId,
  type Status,
} from "@/lib/types";
import { categoryLabel } from "@/lib/format";
import { cn } from "cn";

export default function LibraryPage() {
  return (
    <ClientOnly
      fallback={<div className="h-40 animate-pulse rounded-2xl bg-white/5" />}
    >
      <LibraryInner />
    </ClientOnly>
  );
}

function LibraryInner() {
  const hydrated = useShumiStore((s) => s.hydrated);
  const activities = useShumiStore((s) => s.activities);
  const customCategories = useShumiStore((s) => s.settings.customCategories);

  const [q, setQ] = useState("");
  const [status, setStatus] = useState<Status | "all">("all");
  const [category, setCategory] = useState<CategoryId | "all">("all");
  const [sort, setSort] = useState<"recent" | "interest" | "added" | "title">(
    "recent",
  );

  const filtered = useMemo(() => {
    let list = [...activities];
    if (status !== "all") list = list.filter((a) => a.status === status);
    if (category !== "all") list = list.filter((a) => a.category === category);
    if (q.trim()) {
      const needle = q.trim().toLowerCase();
      list = list.filter(
        (a) =>
          a.title.toLowerCase().includes(needle) ||
          a.notes?.toLowerCase().includes(needle) ||
          a.description?.toLowerCase().includes(needle),
      );
    }
    list.sort((a, b) => {
      if (sort === "title") return a.title.localeCompare(b.title);
      if (sort === "interest") return b.interest - a.interest;
      if (sort === "added")
        return b.dateAdded.localeCompare(a.dateAdded);
      const ad = a.lastActivityDate ?? a.dateAdded;
      const bd = b.lastActivityDate ?? b.dateAdded;
      return bd.localeCompare(ad);
    });
    return list;
  }, [activities, status, category, q, sort]);

  if (!hydrated) {
    return <div className="h-40 animate-pulse rounded-2xl bg-white/5" />;
  }

  const cats: { id: CategoryId | "all"; label: string }[] = [
    { id: "all", label: "All" },
    ...BUILTIN_CATEGORIES.map((id) => ({
      id,
      label: CATEGORY_LABELS[id],
    })),
    ...customCategories.map((c) => ({ id: c.id, label: c.label })),
  ];

  return (
    <div className="space-y-6">
      <header className="flex items-end justify-between gap-3">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl tracking-tight">
            Library
          </h1>
          <p className="text-sm text-white/50">
            Everything you care about, in one place.
          </p>
        </div>
        <QuickAddButton />
      </header>

      <Input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search titles…"
        className="border-white/10 bg-white/5"
      />

      <div className="flex gap-1.5 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {cats.map((c) => (
          <Chip
            key={c.id}
            active={category === c.id}
            onClick={() => setCategory(c.id)}
          >
            {c.label}
          </Chip>
        ))}
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        <Chip active={status === "all"} onClick={() => setStatus("all")}>
          Any status
        </Chip>
        {STATUSES.map((s) => (
          <Chip
            key={s}
            active={status === s}
            onClick={() => setStatus(s)}
          >
            {STATUS_LABELS[s]}
          </Chip>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ["recent", "Recent"],
            ["interest", "Interest"],
            ["added", "Date added"],
            ["title", "Title"],
          ] as const
        ).map(([id, label]) => (
          <Button
            key={id}
            size="xs"
            variant={sort === id ? "default" : "outline"}
            className={
              sort === id
                ? "bg-white/15"
                : "border-white/15 text-white/60"
            }
            onClick={() => setSort(id)}
          >
            {label}
          </Button>
        ))}
      </div>

      <p className="text-xs text-white/40">
        {filtered.length} shown
        {category !== "all"
          ? ` · ${categoryLabel(category, undefined, customCategories)}`
          : ""}
      </p>

      <div className="space-y-2">
        {filtered.map((a) => (
          <ActivityCard key={a.id} activity={a} />
        ))}
        {filtered.length === 0 && (
          <p className="rounded-2xl border border-dashed border-white/10 px-4 py-10 text-center text-sm text-white/40">
            {activities.length === 0
              ? "Nothing here yet. Tap Add to put your first item on the wishlist."
              : "Nothing matches — try clearing filters or add something new."}
          </p>
        )}
      </div>
    </div>
  );
}

function Chip({
  children,
  active,
  onClick,
}: {
  children: React.ReactNode;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "shrink-0 rounded-full px-3 py-1.5 text-xs transition",
        active
          ? "bg-[oklch(0.72_0.12_185)] text-[oklch(0.16_0.03_210)]"
          : "bg-white/5 text-white/60 ring-1 ring-white/10 hover:bg-white/8",
      )}
    >
      {children}
    </button>
  );
}
