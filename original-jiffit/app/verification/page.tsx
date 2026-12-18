import { MyVerificationView } from "@/features/employees/components/my-verification-view";

// Outside the (dashboard) group on purpose: this is where someone who has no
// dashboard access yet is sent, so it must not sit behind the shell that is
// doing the sending.
export default function VerificationRoute() {
  return <MyVerificationView />;
}
