"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { ActivityDetailView } from "@/views/activity-detail";
import { DashboardView } from "@/views/dashboard";
import { LibraryView } from "@/views/library";
import { WhatNextView } from "@/views/what-next";
import { BacklogView } from "@/views/backlog";
import { SettingsView } from "@/views/settings";
import {
  activityIdFromPath,
  stripBase,
  withBase,
} from "@/lib/paths";

export const TAB_ITEMS = [
  { id: "home", href: "/", label: "Home" },
  { id: "library", href: "/library", label: "Library" },
  { id: "next", href: "/next", label: "Pick" },
  { id: "backlog", href: "/backlog", label: "Hold" },
  { id: "settings", href: "/settings", label: "Settings" },
] as const;

export type TabId = (typeof TAB_ITEMS)[number]["id"];

type TabsContextValue = {
  tab: TabId;
  activityId: string | null;
  go: (tab: TabId) => void;
  openActivity: (id: string) => void;
};

const TabsContext = createContext<TabsContextValue | null>(null);

export function tabFromPath(pathname: string): TabId | null {
  const path = stripBase(pathname).replace(/\/$/, "") || "/";
  if (path === "/") return "home";
  if (path === "/library" || path.startsWith("/library/")) return "library";
  if (path === "/next" || path.startsWith("/next/")) return "next";
  if (path === "/backlog" || path.startsWith("/backlog/")) return "backlog";
  if (path === "/settings" || path.startsWith("/settings/")) return "settings";
  return null;
}

function hrefForTab(tab: TabId): string {
  return TAB_ITEMS.find((t) => t.id === tab)?.href ?? "/";
}

function readLocation(): { tab: TabId; activityId: string | null } {
  if (typeof window === "undefined") {
    return { tab: "home", activityId: null };
  }
  const path = window.location.pathname;
  return {
    tab: tabFromPath(path) ?? "home",
    activityId: activityIdFromPath(path),
  };
}

function consumeSpaRedirect(): void {
  if (typeof window === "undefined") return;
  const raw = sessionStorage.getItem("shumi-redirect");
  if (!raw) return;
  sessionStorage.removeItem("shumi-redirect");
  try {
    const url = new URL(raw, window.location.origin);
    window.history.replaceState({}, "", url.pathname + url.search + url.hash);
  } catch {
    // ignore bad redirect payload
  }
}

export function TabsProvider({ children }: { children: ReactNode }) {
  const initial = readLocation();
  const [tab, setTab] = useState<TabId>(initial.tab);
  const [activityId, setActivityId] = useState<string | null>(
    initial.activityId,
  );

  const syncFromLocation = useCallback(() => {
    const next = readLocation();
    setTab(next.tab);
    setActivityId(next.activityId);
  }, []);

  useEffect(() => {
    consumeSpaRedirect();
    syncFromLocation();
    const onPop = () => syncFromLocation();
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [syncFromLocation]);

  const go = useCallback((next: TabId) => {
    setTab(next);
    setActivityId(null);
    const href = withBase(hrefForTab(next));
    if (window.location.pathname !== href) {
      window.history.pushState({}, "", href.endsWith("/") ? href : `${href}/`);
    }
  }, []);

  const openActivity = useCallback((id: string) => {
    setActivityId(id);
    const href = withBase(`/activity/${encodeURIComponent(id)}/`);
    if (window.location.pathname !== href) {
      window.history.pushState({}, "", href);
    }
  }, []);

  const value = useMemo(
    () => ({ tab, activityId, go, openActivity }),
    [tab, activityId, go, openActivity],
  );

  return <TabsContext.Provider value={value}>{children}</TabsContext.Provider>;
}

export function useTabs(): TabsContextValue {
  const ctx = useContext(TabsContext);
  if (!ctx) throw new Error("useTabs must be used within TabsProvider");
  return ctx;
}

/** Main UI: tabs stay mounted; activity detail overlays when open. */
export function PersistentTabs() {
  const { tab, activityId } = useTabs();

  if (activityId) {
    return <ActivityDetailView id={activityId} />;
  }

  return (
    <>
      <section
        className={tab === "home" ? undefined : "hidden"}
        aria-hidden={tab !== "home"}
      >
        <DashboardView />
      </section>
      <section
        className={tab === "library" ? undefined : "hidden"}
        aria-hidden={tab !== "library"}
      >
        <LibraryView />
      </section>
      <section
        className={tab === "next" ? undefined : "hidden"}
        aria-hidden={tab !== "next"}
      >
        <WhatNextView />
      </section>
      <section
        className={tab === "backlog" ? undefined : "hidden"}
        aria-hidden={tab !== "backlog"}
      >
        <BacklogView />
      </section>
      <section
        className={tab === "settings" ? undefined : "hidden"}
        aria-hidden={tab !== "settings"}
      >
        <SettingsView />
      </section>
    </>
  );
}
