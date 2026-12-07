"use client";

import { useEffect } from "react";
import { Toaster } from "@/components/ui/sonner";
import { Onboarding } from "@/components/onboarding";
import { UpdateBanner } from "@/components/update-banner";
import { useShumiStore } from "@/lib/store";
import { startPwa } from "@/lib/pwa";

export function Providers({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    void useShumiStore.persist.rehydrate();
    startPwa();
  }, []);

  return (
    <>
      {children}
      <Onboarding />
      <UpdateBanner />
      <Toaster theme="dark" position="top-center" richColors closeButton />
    </>
  );
}
