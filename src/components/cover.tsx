"use client";

import { useState } from "react";
import { cn } from "cn";
import { Gamepad2, Clapperboard, Wrench, Sparkles } from "lucide-react";
import type { CategoryId } from "@/lib/types";

const iconFor = (category: CategoryId) => {
  if (category === "anime") return Clapperboard;
  if (category === "video-games") return Gamepad2;
  if (category === "gunpla") return Wrench;
  return Sparkles;
};

export function Cover({
  src,
  title,
  category,
  className,
  size = "md",
}: {
  src?: string;
  title: string;
  category: CategoryId;
  className?: string;
  size?: "sm" | "md" | "lg" | "hero";
}) {
  const [failed, setFailed] = useState(false);
  const Icon = iconFor(category);
  const sizes = {
    sm: "h-16 w-12",
    md: "h-28 w-20",
    lg: "h-40 w-28",
    hero: "h-52 w-36 sm:h-64 sm:w-44",
  };

  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-[oklch(0.28_0.04_210)] to-[oklch(0.18_0.03_200)] shadow-[0_8px_24px_-12px_rgba(0,0,0,0.6)] ring-1 ring-white/10",
        sizes[size],
        className,
      )}
    >
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
          onError={() => setFailed(true)}
          loading="lazy"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-1 p-2 text-center">
          <Icon className="size-5 text-[oklch(0.78_0.08_185)] opacity-80" />
          <span className="line-clamp-3 text-[10px] leading-tight text-white/50">
            {title}
          </span>
        </div>
      )}
    </div>
  );
}
