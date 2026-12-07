"use client";

import { useEffect } from "react";
import { Toaster } from "@/components/ui/sonner";
import { Onboarding } from "@/components/onboarding";
import { UpdateBanner } from "@/components/update-banner";
import { useShumiStore } from "@/lib/store";
import { startPwa } from "@/lib/pwa";

export function Providers({ children }: { children: React.ReactNode }) {
  const setHydrated = useShumiStore((s) => s.setHydrated);

  useEffect(() => {
    // zustand persist may already be done; ensure UI unlocks
    setHydrated(true);
    startPwa();
  }, [setHydrated]);

  return (
    <>
      {children}
      <Onboarding />
      <UpdateBanner />
      <Toaster theme="dark" position="top-center" richColors closeButton />
    </>
  );
}
