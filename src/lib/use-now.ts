"use client";

import { useState } from "react";

/**
 * Stable client timestamp for the life of the component.
 * (Do not use useSyncExternalStore + Date.now() — getSnapshot must be cached.)
 */
export function useNow(): number {
  const [now] = useState(() => Date.now());
  return now;
}
