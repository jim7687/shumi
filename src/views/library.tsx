"use client";

import { useMemo, useState } from "react";
import { ActivityCard } from "@/components/activity-card";
import { QuickAddButton } from "@/components/quick-add";
import { Input } from "@/components/ui/input";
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

export function LibraryView() {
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
      if (sort === "added") return b.dateAdded.localeCompare(a.dateAdded);
      const ad = a.lastActivityDate ?? a.dateAdded;
      const bd = b.lastActivityDate ?? b.dateAdded;
      return bd.localeCompare(ad);
    });
    return list;
  }, [activities, status, category, q, sort]);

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
          <p className="text-sm text-muted-foreground">
            Filter and sort every item in the library.
          </p>
        </div>
        <QuickAddButton />
      </header>

      <Input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search titles…"
      />

      <div className="space-y-3">
        <FilterRow>
          {cats.map((c) => (
            <FilterLink
              key={c.id}
              active={category === c.id}
              onClick={() => setCategory(c.id)}
            >
              {c.label}
            </FilterLink>
          ))}
        </FilterRow>

        <FilterRow>
          <FilterLink
            active={status === "all"}
            onClick={() => setStatus("all")}
          >
            Any status
          </FilterLink>
          {STATUSES.map((s) => (
            <FilterLink
              key={s}
              active={status === s}
              onClick={() => setStatus(s)}
            >
              {STATUS_LABELS[s]}
            </FilterLink>
          ))}
        </FilterRow>

        <FilterRow>
          {(
            [
              ["recent", "Recent"],
              ["interest", "Interest"],
              ["added", "Date added"],
              ["title", "Title"],
            ] as const
          ).map(([id, label]) => (
            <FilterLink
              key={id}
              active={sort === id}
              onClick={() => setSort(id)}
            >
              {label}
            </FilterLink>
          ))}
        </FilterRow>
      </div>

      <p className="text-xs text-muted-foreground">
        {filtered.length} shown
        {category !== "all"
          ? ` · ${categoryLabel(category, undefined, customCategories)}`
          : ""}
      </p>

      <div className="border-t border-border">
        {filtered.map((a) => (
          <ActivityCard key={a.id} activity={a} />
        ))}
        {filtered.length === 0 && (
          <p className="py-10 text-center text-sm text-muted-foreground">
            {activities.length === 0
              ? "Nothing here yet. Tap Add to put your first item on the wishlist."
              : "Nothing matches — try clearing filters or add something new."}
          </p>
        )}
      </div>
    </div>
  );
}

function FilterRow({ children }: { children: React.ReactNode }) {
  return (
    <div className="shumi-h-scroll flex gap-x-4 gap-y-1 border-b border-border pb-2">
      {children}
    </div>
  );
}

function FilterLink({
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
        "shrink-0 text-sm transition",
        active
          ? "font-medium text-foreground underline underline-offset-4"
          : "text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}
