import type { Metadata, Viewport } from "next";
import { Fraunces, Outfit } from "next/font/google";
import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { Providers } from "@/components/providers";
import { PwaBootstrap } from "@/components/pwa-bootstrap";
import { withBase } from "@/lib/paths";
import "./globals.css";

const outfit = Outfit({
  variable: "--font-sans",
  subsets: ["latin"],
});

const fraunces = Fraunces({
  variable: "--font-display",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "shumi",
  description:
    "Keep track of the hobbies you’re into, put on hold, or want to start, and log the time you spend.",
  applicationName: "shumi",
  appleWebApp: {
    capable: true,
    // Translucent so the themed page wash fills under the status bar / Dynamic Island.
    // (Opaque `default` painted a white/black system bar that clashed with the theme.)
    // Content stays clear via safe-area padding; toasts sit above the tab bar.
    statusBarStyle: "black-translucent",
    title: "shumi",
  },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: withBase("/icon-192.png"), sizes: "192x192", type: "image/png" },
      { url: withBase("/icon-512.png"), sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: withBase("/apple-touch-icon.png"), sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f6f8" },
    { media: "(prefers-color-scheme: dark)", color: "#1a1b20" },
  ],
  width: "device-width",
  initialScale: 1,
  // No maximumScale: people must be able to pinch-zoom (WCAG 1.4.4).
  viewportFit: "cover",
  // Chrome Android: shrink the layout when the soft keyboard opens.
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${outfit.variable} ${fraunces.variable} h-full`}
    >
      <body className="min-h-full bg-background font-sans text-foreground antialiased">
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var r=document.documentElement;var ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);if(ios)r.classList.add("ios");if(window.matchMedia("(display-mode: standalone)").matches||navigator.standalone)r.classList.add("standalone");})();`,
          }}
        />
        {/* iOS 26+ samples these fixed edge strips for status/home-indicator colour. */}
        <div className="edge-tint edge-tint-top" aria-hidden="true" />
        <div className="edge-tint edge-tint-bottom" aria-hidden="true" />
        <PwaBootstrap />
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
