import { Suspense } from "react";
import { ActivityDetail } from "./activity-detail";

export default function ActivityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-2xl bg-white/5" />
      }
    >
      <ActivityDetail params={params} />
    </Suspense>
  );
}
