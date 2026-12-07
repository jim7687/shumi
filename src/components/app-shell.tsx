"use client";

import { Suspense } from "react";
import { BottomNav } from "./bottom-nav";
import { PersistentTabs, TabsProvider, useTabs } from "./tabs";

function ShellBody({ children }: { children: React.ReactNode }) {
  const { isTabRoute } = useTabs();

  return (
    <div className="relative min-h-dvh">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,oklch(0.22_0.05_200)_0%,transparent_55%),radial-gradient(ellipse_at_bottom_right,oklch(0.2_0.04_60_/0.35)_0%,transparent_40%),oklch(0.12_0.02_210)]"
      />
      <div className="md:pl-56">
        <main className="mx-auto min-h-dvh w-full max-w-3xl px-4 pb-28 pt-[max(1rem,env(safe-area-inset-top))] md:max-w-5xl md:px-8 md:pb-10 md:pt-8">
          <PersistentTabs />
          {!isTabRoute && children}
        </main>
      </div>
      <Suspense fallback={null}>
        <BottomNav />
      </Suspense>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <TabsProvider>
      <ShellBody>{children}</ShellBody>
    </TabsProvider>
  );
}
