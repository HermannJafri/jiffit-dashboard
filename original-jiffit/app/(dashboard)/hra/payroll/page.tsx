import { Suspense } from "react";
import { PayrollHubView } from "@/features/payroll-hub/components/payroll-hub-view";

export const dynamic = "force-dynamic";

export default function PayrollPage() {
  return (
    <Suspense>
      <PayrollHubView />
    </Suspense>
  );
}
