import { rateLimit } from "express-rate-limit";

const rateLimitResponse = {
  success: false,
  message: "Too many requests, please try again later",
  errors: [],
};

// Global limiter for the whole API.
export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: rateLimitResponse,
});

// Stricter limiter for sensitive endpoints (booking creation, payments, etc.).
export const strictRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: rateLimitResponse,
});
