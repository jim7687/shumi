"use client";

import { useSyncExternalStore } from "react";

/** Client clock without a mount-effect delay (and without SSR mismatch). */
export function useNow(): number {
  return useSyncExternalStore(
    () => () => {},
    () => Date.now(),
    () => 0,
  );
}
