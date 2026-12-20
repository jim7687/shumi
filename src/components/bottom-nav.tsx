"use client";

import { useEffect, useState } from "react";
import { cn } from "cn";
import { Compass, Home, Library, Settings } from "lucide-react";
import { TAB_ITEMS, TabLink, useTabs, type TabId } from "./tabs";

const ICONS = {
  home: Home,
  library: Library,
  next: Compass,
  settings: Settings,
} as const;

/** Desktop rows are a fixed 40px with 4px between them; the indicator relies on it. */
const ROW_STEP_PX = 44;

export function BottomNav() {
  const { tab, synced } = useTabs();
  const index = TAB_ITEMS.findIndex((t) => t.id === tab);

  // Place the indicator without motion first, then let it slide on later
  // changes, so it never glides in from Home on a direct load.
  const [animate, setAnimate] = useState(false);
  useEffect(() => {
    if (!synced) return;
    const id = requestAnimationFrame(() => setAnimate(true));
    return () => cancelAnimationFrame(id);
  }, [synced]);

  const showIndicator = synced && index >= 0;
  const motion = animate
    ? "transition-transform duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)]"
    : "";

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:inset-y-0 md:bg-transparent md:right-auto md:w-56 md:border-t-0 md:border-r md:pb-0"
      aria-label="Main"
    >
      <p className="hidden px-6 pt-8 pb-6 font-[family-name:var(--font-display)] text-2xl text-foreground md:block">
        shumi
      </p>

      <div className="relative mx-auto flex max-w-lg md:mx-3 md:max-w-none md:flex-col md:gap-1">
        {/* Phone: a pill behind the icon that slides between tabs. */}
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute top-1.5 left-0 flex h-8 w-1/4 justify-center md:hidden",
            motion,
            !showIndicator && "opacity-0",
          )}
          style={{ transform: `translateX(${Math.max(index, 0) * 100}%)` }}
        >
          <span className="h-full w-14 rounded-full bg-primary/15" />
        </span>
        {/* Desktop: the whole row is highlighted and slides between rows. */}
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-x-0 top-0 hidden h-10 rounded-lg bg-primary/12 md:block",
            motion,
            !showIndicator && "opacity-0",
          )}
          style={{
            transform: `translateY(${Math.max(index, 0) * ROW_STEP_PX}px)`,
          }}
        />

        {TAB_ITEMS.map(({ id, label }) => {
          const Icon = ICONS[id as TabId];
          // No highlight until the URL is read, so Home doesn't flash first.
          const active = synced && tab === id;
          return (
            <TabLink
              key={id}
              tab={id}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative flex flex-1 flex-col items-center gap-0.5 pt-1.5 pb-2 text-xs transition-colors duration-200",
                "md:h-10 md:flex-none md:flex-row md:gap-3 md:rounded-lg md:p-0 md:px-3 md:text-sm",
                active
                  ? "font-semibold text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span className="flex h-8 w-14 items-center justify-center transition-transform duration-150 group-active:scale-90 md:h-auto md:w-auto">
                <Icon
                  className={cn(
                    "size-5 transition-colors duration-200",
                    active && "text-primary-ink",
                  )}
                  strokeWidth={active ? 2.25 : 1.75}
                />
              </span>
              <span>{label}</span>
            </TabLink>
          );
        })}
      </div>
    </nav>
  );
}
