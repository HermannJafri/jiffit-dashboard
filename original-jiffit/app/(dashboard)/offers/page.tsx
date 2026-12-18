import { CouponsView } from "@/features/settings/components/coupons-view";

export const metadata = { title: "Offers & Promo Codes — Jiffit" };
export const dynamic = "force-dynamic";

export default function OffersPage() {
  return <CouponsView />;
}
