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
import { usePathname, useRouter } from "next/navigation";
import { DashboardView } from "@/views/dashboard";
import { LibraryView } from "@/views/library";
import { WhatNextView } from "@/views/what-next";
import { BacklogView } from "@/views/backlog";
import { SettingsView } from "@/views/settings";

export const TAB_ITEMS = [
  { id: "home", href: "/", label: "Home" },
  { id: "library", href: "/library", label: "Library" },
  { id: "next", href: "/next", label: "Pick" },
  { id: "backlog", href: "/backlog", label: "Hold" },
  { id: "settings", href: "/settings", label: "More" },
] as const;

export type TabId = (typeof TAB_ITEMS)[number]["id"];

type TabsContextValue = {
  tab: TabId;
  isTabRoute: boolean;
  go: (tab: TabId) => void;
};

const TabsContext = createContext<TabsContextValue | null>(null);

export function tabFromPath(pathname: string): TabId | null {
  if (pathname === "/") return "home";
  if (pathname === "/library" || pathname.startsWith("/library/")) return "library";
  if (pathname === "/next" || pathname.startsWith("/next/")) return "next";
  if (pathname === "/backlog" || pathname.startsWith("/backlog/")) return "backlog";
  if (pathname === "/settings" || pathname.startsWith("/settings/")) return "settings";
  return null;
}

function hrefForTab(tab: TabId): string {
  return TAB_ITEMS.find((t) => t.id === tab)?.href ?? "/";
}

export function TabsProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const pathTab = tabFromPath(pathname);
  const [tab, setTab] = useState<TabId>(pathTab ?? "home");
  // True after a tab click that left a deep link via history until Next pathname catches up.
  const [forceTab, setForceTab] = useState(false);

  useEffect(() => {
    if (pathTab) {
      setTab(pathTab);
      setForceTab(false);
    } else {
      setForceTab(false);
    }
  }, [pathTab]);

  useEffect(() => {
    const onPop = () => {
      const next = tabFromPath(window.location.pathname);
      if (next) {
        setTab(next);
        setForceTab(true);
      } else {
        setForceTab(false);
      }
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const go = useCallback(
    (next: TabId) => {
      setTab(next);
      const href = hrefForTab(next);
      const onTabAlready = tabFromPath(window.location.pathname) !== null;
      if (onTabAlready) {
        setForceTab(true);
        if (window.location.pathname !== href) {
          window.history.pushState({}, "", href);
        }
        return;
      }
      // Leaving /activity/... — sync the App Router so the detail page unmounts.
      setForceTab(true);
      router.replace(href);
    },
    [router],
  );

  const isTabRoute = pathTab !== null || forceTab;

  const value = useMemo(
    () => ({
      tab,
      isTabRoute,
      go,
    }),
    [tab, isTabRoute, go],
  );

  return <TabsContext.Provider value={value}>{children}</TabsContext.Provider>;
}

export function useTabs(): TabsContextValue {
  const ctx = useContext(TabsContext);
  if (!ctx) throw new Error("useTabs must be used within TabsProvider");
  return ctx;
}

/** Keeps every main tab mounted so switches are instant. */
export function PersistentTabs() {
  const { tab, isTabRoute } = useTabs();

  return (
    <div className={isTabRoute ? undefined : "hidden"} aria-hidden={!isTabRoute}>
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
    </div>
  );
}
