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
      <Toaster
        position="bottom-center"
        richColors
        closeButton
        // Kakitori: float messages above the tab bar, never under the notch.
        offset={{ bottom: "1.5rem" }}
        mobileOffset={{
          bottom: "calc(4.75rem + env(safe-area-inset-bottom, 0px))",
        }}
      />
    </ThemeProvider>
  );
}
