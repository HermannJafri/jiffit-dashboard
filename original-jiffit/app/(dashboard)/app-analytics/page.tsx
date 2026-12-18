import { Suspense } from "react";
import { Skeleton } from "antd";
import { AppAnalyticsView } from "@/features/app-analytics/components/app-analytics-view";

export const dynamic = "force-dynamic";

export default function AppAnalyticsRoute() {
  // The view reads the filters from the URL's query string, which has to sit inside a Suspense boundary.
  return (
    <Suspense fallback={<Skeleton active paragraph={{ rows: 6 }} />}>
      <AppAnalyticsView />
    </Suspense>
  );
}
