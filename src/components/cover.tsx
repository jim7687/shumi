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
  const props = { className, strokeWidth: 1.5 as const };
  if (category === "anime") return <Clapperboard {...props} />;
  if (category === "tv-shows") return <Tv {...props} />;
  if (category === "movies") return <Film {...props} />;
  if (category === "video-games") return <Gamepad2 {...props} />;
  if (category === "gunpla") return <Wrench {...props} />;
  return <Package {...props} />;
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
        "relative shrink-0 overflow-hidden rounded-lg bg-[var(--shumi-cover)] ring-1 ring-border/70",
        sizes[size],
        className,
      )}
    >
      {current ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={current}
          alt=""
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
          onError={() => setIndex((i) => i + 1)}
          loading="lazy"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-1 p-1.5 text-center">
          <CategoryIcon category={category} className="size-4 text-primary/70" />
          <span className="line-clamp-3 text-[10px] leading-tight text-muted-foreground">
            {title}
          </span>
        </div>
      )}
    </div>
  );
}
