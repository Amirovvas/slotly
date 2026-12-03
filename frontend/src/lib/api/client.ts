import axios, { AxiosError } from "axios";
import { env } from "@/lib/env";
import { createClient } from "@/lib/supabase/client";
import type { ApiErrorResponse } from "@/types/api";

// Centralized Axios instance for the Express API (browser side).
export const api = axios.create({
  baseURL: env.NEXT_PUBLIC_API_URL,
  // Generous on purpose: a write (booking, reschedule, adding staff) takes several DB round
  // trips, and a client-side timeout would report failure even though the server finished.
  timeout: 60_000,
  headers: { "Content-Type": "application/json" },
});

// Attach the Supabase access token to every request.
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

// Normalize all failures to ApiError so UI code handles one shape.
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
