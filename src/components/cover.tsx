"use client";

import { useMemo, useState } from "react";
import { cn } from "cn";
import { coverUrlCandidates } from "@/lib/lookup";
import { Clapperboard, Film, Gamepad2, Package, Tv, Wrench } from "lucide-react";
import type { CategoryId } from "@/lib/types";

function CategoryIcon({
  category,
  className,
}: {
  category: CategoryId;
  className?: string;
}) {
  const props = { className, strokeWidth: 1.75 as const, "aria-hidden": true };
  if (category === "anime") return <Clapperboard {...props} />;
  if (category === "tv-shows") return <Tv {...props} />;
  if (category === "movies") return <Film {...props} />;
  if (category === "video-games") return <Gamepad2 {...props} />;
  if (category === "gunpla") return <Wrench {...props} />;
  return <Package {...props} />;
}

/** Hue per built-in category; custom categories get a stable hashed hue. */
const CATEGORY_HUES: Record<string, number> = {
  anime: 330,
  "tv-shows": 210,
  movies: 30,
  "video-games": 265,
  gunpla: 145,
  other: 190,
};

function categoryHue(category: CategoryId): number {
  if (category in CATEGORY_HUES) return CATEGORY_HUES[category]!;
  let h = 0;
  for (const ch of category) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return h;
}

export function Cover({
  src,
  fallbacks,
  title,
  category,
  className,
  size = "md",
}: {
  src?: string;
  fallbacks?: string[];
  title: string;
  category: CategoryId;
  className?: string;
  size?: "sm" | "md" | "lg" | "hero";
}) {
  const candidates = useMemo(
    () => coverUrlCandidates(src, fallbacks),
    [src, fallbacks],
  );
  const resetKey = candidates.join("\0");
  const [index, setIndex] = useState(0);
  const [seenKey, setSeenKey] = useState(resetKey);
  // Reset when the cover URL set changes (React-recommended during-render adjust).
  if (seenKey !== resetKey) {
    setSeenKey(resetKey);
    setIndex(0);
  }

  const current = candidates[seenKey === resetKey ? index : 0];
  const sizes = {
    sm: "h-14 w-10",
    md: "h-24 w-[4.5rem]",
    lg: "h-36 w-24",
    hero: "h-48 w-32 sm:h-56 sm:w-40",
  };

  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden rounded-lg bg-[var(--shumi-cover)] ring-1 ring-inset ring-black/5 dark:ring-white/10",
        sizes[size],
        className,
      )}
    >
      {current ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={current}
          alt=""
          className="h-full w-full object-cover"
          onError={() => setIndex((i) => i + 1)}
          loading="lazy"
        />
      ) : (
        // No art: the title's initial in the display face on a soft
        // category-tinted tile, with the category's icon in the corner.
        <div
          role="img"
          aria-label={title}
          className="relative flex h-full w-full items-center justify-center text-[hsl(var(--cover-hue)_42%_30%)] dark:text-[hsl(var(--cover-hue)_45%_80%)]"
          style={
            {
              "--cover-hue": categoryHue(category),
              backgroundImage:
                "linear-gradient(160deg, hsl(var(--cover-hue) 60% 60% / 0.30), hsl(var(--cover-hue) 55% 50% / 0.10))",
            } as React.CSSProperties
          }
        >
          <span
            aria-hidden
            className={cn(
              "font-[family-name:var(--font-display)] leading-none",
              size === "sm"
                ? "text-xl"
                : size === "md"
                  ? "text-3xl"
                  : "text-5xl",
            )}
          >
            {initialOf(title)}
          </span>
          {size !== "sm" && (
            <CategoryIcon
              category={category}
              className={cn(
                "absolute opacity-55",
                size === "md" ? "right-1.5 bottom-1.5 size-3.5" : "right-2 bottom-2 size-4",
              )}
            />
          )}
        </div>
      )}
    </div>
  );
}

/** First letter or digit of a title, skipping a leading "The"/"A". */
function initialOf(title: string): string {
  const t = title.trim().replace(/^(the|a|an)\s+/i, "");
  const m = t.match(/[\p{L}\p{N}]/u);
  return m ? m[0].toUpperCase() : "·";
}
