import type { ApiSuccessResponse } from "@/types/api";
import { api } from "./client";

type Params = Record<string, string | number | boolean | undefined | null>;

const clean = (params?: Params) =>
  params ? Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "")) : undefined;

/** Thin typed wrappers that unwrap the `{ success, data }` envelope. */
export const http = {
  get: async <T>(url: string, params?: Params) => (await api.get<ApiSuccessResponse<T>>(url, { params: clean(params) })).data.data,
  post: async <T>(url: string, body?: unknown, headers?: Record<string, string>, opts?: { timeout?: number }) =>
    (await api.post<ApiSuccessResponse<T>>(url, body ?? {}, { headers, timeout: opts?.timeout })).data.data,
  patch: async <T>(url: string, body?: unknown) => (await api.patch<ApiSuccessResponse<T>>(url, body ?? {})).data.data,
  put: async <T>(url: string, body?: unknown) => (await api.put<ApiSuccessResponse<T>>(url, body ?? {})).data.data,
  delete: async <T>(url: string) => (await api.delete<ApiSuccessResponse<T>>(url)).data.data,
};
