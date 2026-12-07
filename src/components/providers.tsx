"use client";

import { useEffect } from "react";
import { Toaster } from "@/components/ui/sonner";
import { useShumiStore } from "@/lib/store";

export function Providers({ children }: { children: React.ReactNode }) {
  const setHydrated = useShumiStore((s) => s.setHydrated);

  useEffect(() => {
    // zustand persist may already be done; ensure UI unlocks
    setHydrated(true);
  }, [setHydrated]);

  return (
    <>
      {children}
      <Toaster theme="dark" position="top-center" richColors closeButton />
    </>
  );
}
