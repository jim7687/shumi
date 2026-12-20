"use client";

import type { ReactNode } from "react";
import { cn } from "cn";

/**
 * Keeps children mounted and only hides them, so tab state survives. The
 * animation replays each time a tab is shown again (display none -> block).
 */
export function FadeShow({
  show,
  className,
  children,
}: {
  show: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(show ? "shumi-tab-in" : "hidden", className)}
      aria-hidden={!show}
    >
      {children}
    </div>
  );
}
