"use client";

import { BottomNav } from "./bottom-nav";
import { PersistentTabs, TabsProvider } from "./tabs";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <TabsProvider>
      <div className="relative min-h-dvh">
        <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 shumi-shell-bg" />
        <div className="md:pl-56">
          <main className="mx-auto min-h-dvh w-full max-w-3xl px-4 pb-28 pt-[max(1rem,env(safe-area-inset-top))] md:max-w-5xl md:px-8 md:pb-10 md:pt-8">
            <PersistentTabs />
            <div className="hidden">{children}</div>
          </main>
        </div>
        <BottomNav />
      </div>
    </TabsProvider>
  );
}
