"use client";

import { useEffect } from "react";
import { create } from "zustand";
import type { CategoryId, Status } from "./types";

export type LibrarySort = "recent" | "interest" | "added" | "title";

type LibraryFilters = {
  q: string;
  status: Status | "all";
  category: CategoryId | "all";
  sort: LibrarySort;
  compact: boolean;
  setCompact: (compact: boolean) => void;
  reset: () => void;
  setQ: (q: string) => void;
  setStatus: (status: Status | "all") => void;
  setCategory: (category: CategoryId | "all") => void;
  setSort: (sort: LibrarySort) => void;
};

/**
 * Library search/filter state, kept outside the view so it survives opening
 * an item and so other screens (Home "See all") can preset it.
 */
export const useLibraryFilters = create<LibraryFilters>()((set) => ({
  q: "",
  status: "all",
  category: "all",
  sort: "recent",
  compact: false,
  setCompact: (compact) => set({ compact }),
  reset: () => set({ q: "", status: "all", category: "all", sort: "recent" }),
  setQ: (q) => set({ q }),
  setStatus: (status) => set({ status }),
  setCategory: (category) => set({ category }),
  setSort: (sort) => set({ sort }),
}));

const SORTS: LibrarySort[] = ["recent", "interest", "added", "title"];

/** Read filters from a query string; anything missing goes back to default. */
function filtersFromSearch(search: string) {
  const p = new URLSearchParams(search);
  const sort = p.get("sort") as LibrarySort | null;
  return {
    q: p.get("q") ?? "",
    status: (p.get("status") as Status | null) ?? "all",
    category: (p.get("type") as CategoryId | null) ?? "all",
    sort: sort && SORTS.includes(sort) ? sort : "recent",
  } as const;
}

function searchFromFilters(f: {
  q: string;
  status: string;
  category: string;
  sort: LibrarySort;
}): string {
  const p = new URLSearchParams();
  if (f.q.trim()) p.set("q", f.q.trim());
  if (f.status !== "all") p.set("status", f.status);
  if (f.category !== "all") p.set("type", f.category);
  if (f.sort !== "recent") p.set("sort", f.sort);
  const s = p.toString();
  return s ? `?${s}` : "";
}

/**
 * Mirror the Library filters in the URL while the Library is on screen, so a
 * refresh, a shared link or Back keeps the same filtered list.
 */
export function useLibraryUrlSync(isOpen: boolean) {
  const q = useLibraryFilters((s) => s.q);
  const status = useLibraryFilters((s) => s.status);
  const category = useLibraryFilters((s) => s.category);
  const sort = useLibraryFilters((s) => s.sort);

  // URL -> filters: on first load and when Back/Forward lands on the Library.
  useEffect(() => {
    if (!isOpen) return;
    const read = () => {
      if (!window.location.search) return;
      useLibraryFilters.setState(filtersFromSearch(window.location.search));
    };
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, [isOpen]);

  // Filters -> URL, without adding history entries for each keystroke.
  useEffect(() => {
    if (!isOpen) return;
    const search = searchFromFilters({ q, status, category, sort });
    // Deferred: right after a tab switch, Next's router re-applies its own
    // copy of the URL, which would wipe a replace made in the same tick.
    const id = window.setTimeout(() => {
      if (window.location.search === search) return;
      const { pathname, hash } = window.location;
      window.history.replaceState(
        window.history.state,
        "",
        pathname + search + hash,
      );
    }, 50);
    return () => window.clearTimeout(id);
  }, [isOpen, q, status, category, sort]);
}
