import type { MetadataRoute } from "next";
import { withBase } from "@/lib/paths";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "shumi",
    short_name: "shumi",
    description:
      "Hobby manager — active, on hold, up next, wishlist, session logs.",
    start_url: withBase("/"),
    scope: withBase("/"),
    display: "standalone",
    background_color: "#1a1b20",
    theme_color: "#1a1b20",
    orientation: "portrait-primary",
    icons: [
      {
        src: withBase("/icon-192.png"),
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: withBase("/icon-512.png"),
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: withBase("/icon-512.png"),
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
