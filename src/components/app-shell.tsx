"use client";

import { BottomNav } from "./bottom-nav";
import { PersistentTabs, TabsProvider } from "./tabs";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <TabsProvider>
      <div className="shumi-shell-bg relative min-h-dvh">
        <div className="md:pl-56">
          <main className="mx-auto min-h-dvh w-full max-w-3xl px-4 pb-28 pt-[max(1.25rem,env(safe-area-inset-top))] md:px-10 md:pb-12 md:pt-8">
            <PersistentTabs />
            <div className="hidden">{children}</div>
          </main>
        </div>
        <BottomNav />
      </div>
    </TabsProvider>
  );
}
