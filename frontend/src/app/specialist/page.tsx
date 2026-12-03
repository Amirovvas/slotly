"use client";

import { SpecialistOverview } from "@/features/dashboard/components/SpecialistOverview";
import { WithSpecialist } from "@/features/dashboard/components/SpecialistPage";

export default function SpecialistOverviewPage() {
  return <WithSpecialist>{(s) => <SpecialistOverview specialist={s} />}</WithSpecialist>;
}
