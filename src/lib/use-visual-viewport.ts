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
    const read = (): VisualViewportLayout => {
      const vv = window.visualViewport;
      if (!vv) {
        return {
          height: window.innerHeight,
          bottomOffset: 0,
          keyboardOpen: false,
        };
      }
      const height = Math.round(vv.height);
      const bottomOffset = Math.max(
        0,
        Math.round(window.innerHeight - vv.height - vv.offsetTop),
      );
      return {
        height,
        bottomOffset,
        keyboardOpen: bottomOffset > 80,
      };
    };

    const onChange = () => setLayout(read());
    onChange();

    const vv = window.visualViewport;
    vv?.addEventListener("resize", onChange);
    vv?.addEventListener("scroll", onChange);
    window.addEventListener("resize", onChange);
    return () => {
      vv?.removeEventListener("resize", onChange);
      vv?.removeEventListener("scroll", onChange);
      window.removeEventListener("resize", onChange);
    };
  }, []);

  return layout;
}
