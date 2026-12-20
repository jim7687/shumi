import type { MetadataRoute } from "next";
import { withBase } from "@/lib/paths";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "shumi",
    short_name: "shumi",
    description:
      "Keep track of the hobbies you’re into, put on hold, or want to start, and log the time you spend.",
    start_url: withBase("/"),
    scope: withBase("/"),
    display: "standalone",
    background_color: "#1a1b20",
    theme_color: "#1a1b20",
    icons: [
      {
        src: withBase("/icon-mark-192.png"),
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: withBase("/icon-mark.png"),
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: withBase("/icon-maskable-192.png"),
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: withBase("/icon-maskable-512.png"),
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
