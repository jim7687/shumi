"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "cn";

type Edge = { left: boolean; right: boolean };

/**
 * Horizontal chip/rail scroller. When content overflows, fades the edges
 * into the panel surface (--card) and shows arrow buttons so mouse users
 * can reach clipped items without dragging.
 */
export function HScroll({
  children,
  className,
  contentClassName,
}: {
  children: ReactNode;
  className?: string;
  contentClassName?: string;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState<Edge>({ left: false, right: false });

  const sync = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    if (max <= 1) {
      setEdge({ left: false, right: false });
      return;
    }
    setEdge({
      left: el.scrollLeft > 2,
      right: el.scrollLeft < max - 2,
    });
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    sync();
    const onScroll = () => sync();
    el.addEventListener("scroll", onScroll, { passive: true });
    const ro = new ResizeObserver(() => sync());
    ro.observe(el);
    // Children width changes (fonts, new chips)
    const mo = new MutationObserver(() => sync());
    mo.observe(el, { childList: true, subtree: true, characterData: true });
    window.addEventListener("resize", sync);
    return () => {
      el.removeEventListener("scroll", onScroll);
      ro.disconnect();
      mo.disconnect();
      window.removeEventListener("resize", sync);
    };
  }, [sync, children]);

  function scrollByDir(dir: -1 | 1) {
    const el = scrollerRef.current;
    if (!el) return;
    const step = Math.max(120, Math.round(el.clientWidth * 0.55));
    el.scrollBy({ left: dir * step, behavior: "smooth" });
  }

  return (
    <div className={cn("relative", className)}>
      <div
        ref={scrollerRef}
        className={cn("shumi-h-scroll flex gap-1.5", contentClassName)}
      >
        {children}
      </div>

      {edge.left && (
        <EdgeCue
          side="left"
          onClick={() => scrollByDir(-1)}
          label="Scroll filters left"
        />
      )}
      {edge.right && (
        <EdgeCue
          side="right"
          onClick={() => scrollByDir(1)}
          label="Scroll filters right"
        />
      )}
    </div>
  );
}

function EdgeCue({
  side,
  onClick,
  label,
}: {
  side: "left" | "right";
  onClick: () => void;
  label: string;
}) {
  const isLeft = side === "left";
  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-y-0 z-10 flex w-9 items-center",
        isLeft ? "left-0 justify-start" : "right-0 justify-end",
      )}
    >
      <div
        aria-hidden
        className={cn(
          "absolute inset-y-0 w-11",
          isLeft
            ? "left-0 bg-gradient-to-r from-[var(--shumi-h-fade)] from-35% via-[color-mix(in_oklab,var(--shumi-h-fade)_55%,transparent)] to-transparent"
            : "right-0 bg-gradient-to-l from-[var(--shumi-h-fade)] from-35% via-[color-mix(in_oklab,var(--shumi-h-fade)_55%,transparent)] to-transparent",
        )}
      />
      <button
        type="button"
        aria-label={label}
        onClick={onClick}
        className={cn(
          "pointer-events-auto relative z-10 flex size-6 items-center justify-center rounded-full border border-border/70 bg-[var(--shumi-h-fade)] text-muted-foreground transition hover:border-border hover:text-foreground",
          isLeft ? "ml-0.5" : "mr-0.5",
        )}
      >
        {isLeft ? (
          <ChevronLeft className="size-3.5" strokeWidth={2.25} />
        ) : (
          <ChevronRight className="size-3.5" strokeWidth={2.25} />
        )}
      </button>
    </div>
  );
}
