import { Suspense } from "react";
import { GeographyView } from "@/features/master/components/geography-view";

export default function GeographyPage() {
  return (
    <Suspense>
      <GeographyView />
    </Suspense>
  );
}
