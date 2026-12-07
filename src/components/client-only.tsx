"use client";

import { useEffect, useState } from "react";

/** Renders children only after mount — avoids prerender hitting Date.now / local store. */
export function ClientOnly({
  children,
  fallback = null,
}: {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  if (!ready) return <>{fallback}</>;
  return <>{children}</>;
}
