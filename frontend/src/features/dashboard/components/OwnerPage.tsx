"use client";

import type { ReactNode } from "react";
import { ErrorState, LoadingRows } from "@/components/ui";
import { useManagedBusiness } from "@/features/auth/hooks";
import { useBusiness } from "@/features/businesses/api";
import type { BusinessDetail } from "@/types/api-models";

/** Resolves the managed business for owner pages and renders children with it. */
export function WithBusiness({ children }: { children: (business: BusinessDetail) => ReactNode }) {
  const { businessId } = useManagedBusiness();
  const business = useBusiness(businessId);
  if (business.isError) return <ErrorState error={business.error} onRetry={() => business.refetch()} />;
  if (!business.data) return <LoadingRows rows={3} height={100} />;
  return <>{children(business.data)}</>;
}
