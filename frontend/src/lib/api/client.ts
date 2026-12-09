import axios, { AxiosError } from "axios";
import type { ApiErrorResponse } from "@/types/api";

export const api = axios.create({
  baseURL: "/api/v1",
  timeout: 60_000,
  headers: { "Content-Type": "application/json" },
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
