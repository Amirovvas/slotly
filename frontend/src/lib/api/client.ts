import axios, { AxiosError } from "axios";
import { env } from "@/lib/env";
import { createClient } from "@/lib/supabase/client";
import type { ApiErrorResponse } from "@/types/api";

export const api = axios.create({
  baseURL: env.NEXT_PUBLIC_API_URL,
  timeout: 60_000,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use(async (config) => {
  const supabase = createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (session?.access_token) {
    config.headers.Authorization = `Bearer ${session.access_token}`;
  }
  return config;
});

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number | undefined,
    public readonly errors: ApiErrorResponse["errors"] = [],
  ) {
    super(message);
    this.name = "ApiError";
  }
}

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorResponse>) => {
    const body = error.response?.data;
    return Promise.reject(
      new ApiError(
        body?.message ?? error.message ?? "Network error",
        error.response?.status,
        body?.errors ?? [],
      ),
    );
  },
);
