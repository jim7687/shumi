"use client";

import { useEffect } from "react";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/theme-provider";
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
    <ThemeProvider>
      {children}
      <Onboarding />
      <UpdateBanner />
      <Toaster position="top-center" richColors closeButton />
    </ThemeProvider>
  );
}
