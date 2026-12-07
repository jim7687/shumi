"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "cn";

/** Keeps children mounted; fades in whenever `show` becomes true. */
export function FadeShow({
  show,
  className,
  children,
}: {
  show: boolean;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!show || !el) return;
    el.classList.remove("shumi-fade-in");
    // Force reflow so the animation can restart.
    void el.offsetWidth;
    el.classList.add("shumi-fade-in");
  }, [show]);

  return (
    <div
      ref={ref}
      className={cn(!show && "hidden", className)}
      aria-hidden={!show}
    >
      {children}
    </div>
  );
}
