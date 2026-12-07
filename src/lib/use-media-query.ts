"use client";

import { useEffect, useState } from "react";

/** Match a CSS media query after mount (false during SSR / first paint). */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia(query);
    const sync = () => setMatches(mql.matches);
    sync();
    mql.addEventListener("change", sync);
    return () => mql.removeEventListener("change", sync);
  }, [query]);

  return matches;
}

/** Tailwind `md` breakpoint (768px). */
export function useIsDesktop(): boolean {
  return useMediaQuery("(min-width: 768px)");
}
