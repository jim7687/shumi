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
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border/80 bg-[var(--shumi-nav)] backdrop-blur-md pb-[env(safe-area-inset-bottom)] md:left-0 md:top-0 md:bottom-0 md:w-56 md:border-r md:border-t-0 md:bg-[var(--shumi-nav-solid)] md:backdrop-blur-none"
      aria-label="Main"
    >
      <div className="mx-auto flex max-w-lg items-stretch justify-around px-1.5 pt-1.5 md:max-w-none md:flex-col md:gap-1 md:px-3 md:pt-8">
        <div className="mb-6 hidden px-3 md:block">
          <p className="font-[family-name:var(--font-display)] text-2xl tracking-tight text-[var(--shumi-brand)]">
            shumi
          </p>
          <p className="text-xs text-muted-foreground">hobby manager</p>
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
                  ? "bg-primary/10 text-primary md:bg-primary/12"
                  : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
              )}
            >
              <Icon className="size-5" strokeWidth={active ? 2.25 : 1.75} />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
