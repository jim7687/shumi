import type { Status } from "./types";

/** Soft tint + saturated label — readable on light and dark surfaces. */
export const STATUS_BADGE_CLASS: Record<Status, string> = {
  active: "bg-status-active-bg text-status-active",
  "on-hold": "bg-status-hold-bg text-status-hold",
  wishlist: "bg-status-wishlist-bg text-status-wishlist",
  "let-go": "bg-status-dropped-bg text-status-dropped",
  "up-next": "bg-status-up-next-bg text-status-up-next",
  completed: "bg-status-completed-bg text-status-completed",
};

export function statusBadgeClass(status: Status): string {
  return STATUS_BADGE_CLASS[status];
}

/** Solid dot colour for a status (the vivid badge fill; used in menus). */
const STATUS_DOT_CLASS: Record<Status, string> = {
  active: "bg-status-active-bg",
  "on-hold": "bg-status-hold-bg",
  wishlist: "bg-status-wishlist-bg",
  "let-go": "bg-status-dropped-bg",
  "up-next": "bg-status-up-next-bg",
  completed: "bg-status-completed-bg",
};

export function statusDotClass(status: Status): string {
  return STATUS_DOT_CLASS[status];
}
