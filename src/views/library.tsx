"use client";

import { PageHeader } from "@/components/page-header";
import { useMemo } from "react";
import { ActivityCard, ItemList } from "@/components/activity-card";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LayoutList, Rows3, Search } from "lucide-react";
import { useTabs } from "@/components/tabs";
import {
  useLibraryFilters,
  useLibraryUrlSync,
  type LibrarySort,
} from "@/lib/library-filters";

export function LibraryView() {
  const activities = useShumiStore((s) => s.activities);
  const customCategories = useShumiStore((s) => s.settings.customCategories);

  const {
    q,
    status,
    category,
    sort,
    compact,
    setQ,
    setStatus,
    setCategory,
    setSort,
    setCompact,
    reset,
  } = useLibraryFilters();
  const { tab, activityId } = useTabs();
  useLibraryUrlSync(tab === "library" && !activityId);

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
    { id: "all", label: "All types" },
    ...BUILTIN_CATEGORIES.map((id) => ({
      id,
      label: CATEGORY_LABELS[id],
    })),
    ...customCategories.map((c) => ({ id: c.id, label: c.label })),
  ];

  const filtering = q.trim() !== "" || status !== "all" || category !== "all";

  return (
    <div className="space-y-8">
      <PageHeader
        title="Library"
        subtitle={`${activities.length} item${activities.length === 1 ? "" : "s"}`}
        action={<QuickAddButton />}
      />

      <div className="space-y-3">

      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          aria-label="Search library"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search titles and notes…"
          className="bg-card pl-9"
        />
      </div>

      <div className="grid grid-cols-3 gap-2">
        <FilterSelect
          label="Category"
          value={category}
          onChange={(v) => setCategory(v as CategoryId | "all")}
          options={cats.map((c) => ({ value: c.id, label: c.label }))}
        />
        <FilterSelect
          label="Status"
          value={status}
          onChange={(v) => setStatus(v as Status | "all")}
          options={[
            { value: "all", label: "Any status" },
            ...STATUSES.map((st) => ({ value: st, label: STATUS_LABELS[st] })),
          ]}
        />
        <FilterSelect
          label="Sort"
          value={sort}
          onChange={(v) => setSort(v as LibrarySort)}
          options={[
            { value: "recent", label: "Recent" },
            { value: "interest", label: "Interest" },
            { value: "added", label: "Date added" },
            { value: "title", label: "Title" },
          ]}
        />
      </div>

      <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
        <p aria-live="polite" className="flex items-center gap-3">
          {filtered.length} shown
          {filtering && (
            <>
              <button
                type="button"
                onClick={reset}
                className="font-medium text-primary-ink hover:underline"
              >
                Clear filters
              </button>
            </>
          )}
        </p>
        <button
          type="button"
          onClick={() => setCompact(!compact)}
          aria-pressed={compact}
          className="inline-flex min-h-11 items-center gap-1.5 hover:text-foreground"
        >
          {compact ? (
            <LayoutList className="size-4" />
          ) : (
            <Rows3 className="size-4" />
          )}
          {compact ? "Comfortable" : "Compact"}
        </button>
      </div>

      </div>

      {filtered.length > 0 && (
        <ItemList>
          {filtered.map((a) => (
            <li key={a.id}>
              <ActivityCard activity={a} compact={compact} />
            </li>
          ))}
        </ItemList>
      )}
      <div>
        {filtered.length === 0 && (
          <div className="py-10 text-sm text-muted-foreground">
            {activities.length === 0 ? (
              "Nothing here yet. Tap Add to put your first item on the wishlist."
            ) : (
              <>
                Nothing matches.{" "}
                <button
                  type="button"
                  onClick={reset}
                  className="font-medium text-primary-ink hover:underline"
                >
                  Clear filters
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        aria-label={label}
        className="w-full min-w-0 bg-card [&>span]:truncate"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper" align="start">
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value} className="min-h-10">
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
