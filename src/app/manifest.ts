import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Cove — hobby harbor",
    short_name: "Cove",
    description:
      "Personal hobby & entertainment library. Calm overview, gentle next picks, no guilt.",
    start_url: "/",
    display: "standalone",
    background_color: "#0f1c22",
    theme_color: "#0f1c22",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
