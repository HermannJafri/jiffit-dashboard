import { Suspense } from "react";
import { BookingsView } from "@/features/bookings/components/bookings-view";

// The All tab reads its starting filters from the URL (Home's cards link in).
export const dynamic = "force-dynamic";

export default function BookingsRoute() {
  return (
    <Suspense>
      <BookingsView />
    </Suspense>
  );
}
