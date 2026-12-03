"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { ApiSuccessResponse } from "@/types/api";

export type UploadKind = "business-cover" | "business-logo" | "service-image" | "specialist-photo" | "avatar";

export const UPLOAD_LIMITS: Record<UploadKind, number> = {
  "business-cover": 5,
  "business-logo": 5,
  "service-image": 5,
  "specialist-photo": 5,
  avatar: 2,
};
export const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

/** Sends the file as the raw body to POST /uploads; the server re-validates type/size and permissions. */
export function useUpload(kind: UploadKind, targetId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (file: File) => {
      const res = await api.post<ApiSuccessResponse<{ url: string }>>("/uploads", file, {
        params: { kind, targetId },
        headers: { "Content-Type": file.type },
        timeout: 60_000,
      });
      return res.data.data;
    },
    onSuccess: () =>
      Promise.all(["me", "business", "businesses", "services", "specialist", "specialists"].map((key) => qc.invalidateQueries({ queryKey: [key] }))),
  });
}
