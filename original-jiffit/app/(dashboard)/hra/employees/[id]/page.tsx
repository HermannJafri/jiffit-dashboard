"use client";

import { use } from "react";
import { EmployeeProfileView } from "@/features/hra/components/employee-profile-view";

export default function EmployeeProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <EmployeeProfileView employeeId={Number(id)} />;
}
