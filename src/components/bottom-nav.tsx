"use client";

import { cn } from "cn";
import { Compass, Home, Library, ListTodo, Settings } from "lucide-react";
import { TAB_ITEMS, useTabs, type TabId } from "./tabs";

const ICONS = {
  home: Home,
  library: Library,
  next: Compass,
  backlog: ListTodo,
  settings: Settings,
} as const;

export function BottomNav() {
  const { tab, go } = useTabs();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[oklch(0.14_0.02_210_/0.92)] backdrop-blur-xl pb-[env(safe-area-inset-bottom)] md:left-0 md:top-0 md:bottom-0 md:w-56 md:border-r md:border-t-0 md:bg-[oklch(0.13_0.025_210)] md:backdrop-blur-none"
      aria-label="Main"
    >
      <div className="mx-auto flex max-w-lg items-stretch justify-around px-1 pt-1 md:max-w-none md:flex-col md:gap-1 md:px-3 md:pt-8">
        <div className="mb-6 hidden px-3 md:block">
          <p className="font-[family-name:var(--font-display)] text-2xl tracking-tight text-[oklch(0.92_0.03_185)]">
            shumi
          </p>
          <p className="text-xs text-white/45">hobby manager</p>
        </div>
        {TAB_ITEMS.map(({ id, label }) => {
          const Icon = ICONS[id as TabId];
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => go(id)}
              className={cn(
                "flex flex-1 flex-col items-center gap-0.5 rounded-xl px-2 py-2 text-[11px] transition md:flex-row md:gap-3 md:px-3 md:py-2.5 md:text-sm",
                active
                  ? "text-[oklch(0.88_0.09_185)] md:bg-white/8"
                  : "text-white/45 hover:text-white/75",
              )}
            >
              <Icon
                className={cn(
                  "size-5",
                  active && "drop-shadow-[0_0_8px_oklch(0.7_0.1_185/0.5)]",
                )}
                strokeWidth={active ? 2.25 : 1.75}
              />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
