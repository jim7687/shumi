"use client"

import { useSyncExternalStore } from "react"
import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react"

const DESKTOP = "(min-width: 768px)"

function subscribe(onChange: () => void) {
  const mq = window.matchMedia(DESKTOP)
  mq.addEventListener("change", onChange)
  return () => mq.removeEventListener("change", onChange)
}

/**
 * Toasts stay out of the way of what you're doing: on a phone they sit at the
 * top, clear of the tab bar, the Log buttons and sheet actions; on desktop
 * they sit bottom right, away from the sidebar and the content. They clear
 * themselves after 3s (toasts with an action like Undo set their own time),
 * can be swiped away, and have a full 44px close button.
 */
const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()
  const desktop = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(DESKTOP).matches,
    () => false,
  )

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      position={desktop ? "bottom-right" : "top-center"}
      swipeDirections={desktop ? ["right", "bottom"] : ["top", "left", "right"]}
      offset={{ bottom: "1.5rem", right: "1.5rem" }}
      mobileOffset={{
        top: "calc(0.75rem + env(safe-area-inset-top, 0px))",
        left: "0.75rem",
        right: "0.75rem",
      }}
      duration={3000}
      visibleToasts={2}
      closeButton
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "shumi-toast",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
