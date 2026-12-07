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
import { FadeShow } from "@/components/fade-show";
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
  // Always start as home/null so SSR and the first client paint match.
  // Location is applied in useEffect after mount (and after SPA redirect).
  const [tab, setTab] = useState<TabId>("home");
  const [activityId, setActivityId] = useState<string | null>(null);

  const syncFromLocation = useCallback(() => {
    const next = readLocation();
    setTab(next.tab);
    setActivityId(next.activityId);
  }, []);

  useEffect(() => {
    consumeSpaRedirect();
    // Defer so the first paint matches SSR (home), then sync from the URL.
    const id = window.setTimeout(() => syncFromLocation(), 0);
    const onPop = () => syncFromLocation();
    window.addEventListener("popstate", onPop);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("popstate", onPop);
    };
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
    return (
      <div className="shumi-fade-in">
        <ActivityDetailView id={activityId} />
      </div>
    );
  }

  return (
    <>
      <FadeShow show={tab === "home"}>
        <DashboardView />
      </FadeShow>
      <FadeShow show={tab === "library"}>
        <LibraryView />
      </FadeShow>
      <FadeShow show={tab === "next"}>
        <WhatNextView />
      </FadeShow>
      <FadeShow show={tab === "backlog"}>
        <BacklogView />
      </FadeShow>
      <FadeShow show={tab === "settings"}>
        <SettingsView />
      </FadeShow>
    </>
  );
}
