"use client";

import { useEffect, useState } from "react";

export type VisualViewportLayout = {
  /** Visible viewport height (above the keyboard when open). */
  height: number;
  /** Offset to apply to `bottom` on fixed bottom sheets. */
  bottomOffset: number;
  keyboardOpen: boolean;
};

/**
 * Track the visual viewport so fixed bottom sheets can sit above the
 * on-screen keyboard (iOS/Android often leave layout `vh` unchanged).
 */
export function useVisualViewportLayout(): VisualViewportLayout | null {
  const [layout, setLayout] = useState<VisualViewportLayout | null>(null);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) {
      setLayout({
        height: window.innerHeight,
        bottomOffset: 0,
        keyboardOpen: false,
      });
      return;
    }

    const update = () => {
      const height = Math.round(vv.height);
      const bottomOffset = Math.max(
        0,
        Math.round(window.innerHeight - vv.height - vv.offsetTop),
      );
      setLayout({
        height,
        bottomOffset,
        keyboardOpen: bottomOffset > 80,
      });
    };

    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return layout;
}
