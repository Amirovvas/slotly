"use client";

import type { ReactNode } from "react";
import { ErrorState, LoadingRows } from "@/components/ui";
import { useOwnSpecialist } from "@/features/auth/hooks";
import { useSpecialist } from "@/features/businesses/api";
import type { Specialist } from "@/types/api-models";

/** Resolves the current user's specialist record for specialist pages. */
export function WithSpecialist({ children }: { children: (specialist: Specialist) => ReactNode }) {
  const { specialistId } = useOwnSpecialist();
  const specialist = useSpecialist(specialistId);
  if (specialist.isError) return <ErrorState error={specialist.error} onRetry={() => specialist.refetch()} />;
  if (!specialist.data) return <LoadingRows rows={3} height={100} />;
  return <>{children(specialist.data)}</>;
}
