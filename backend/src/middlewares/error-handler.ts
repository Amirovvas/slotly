import type { ErrorRequestHandler, RequestHandler } from "express";
import { z } from "zod";
import { isProduction } from "../config/env.js";
import { logger } from "../config/logger.js";
import { AppError } from "../utils/app-error.js";
import { clearSessionCookie, SESSION_COOKIE } from "../utils/session.js";

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(AppError.notFound(`Route ${req.method} ${req.originalUrl} not found`));
};

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  if (err instanceof AppError) {
    if (err.statusCode === 401 && req.cookies?.[SESSION_COOKIE] && req.path !== "/api/v1/auth/login") clearSessionCookie(res);
    res.status(err.statusCode).json({ success: false, message: err.message, errors: err.errors });
    return;
  }

  if (err instanceof z.ZodError) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: err.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
    });
    return;
  }

  if ((err as { type?: string })?.type === "entity.too.large") {
    res.status(413).json({ success: false, message: "File is too large", errors: [] });
    return;
  }

  if (err instanceof SyntaxError && "body" in err) {
    res.status(400).json({ success: false, message: "Malformed JSON body", errors: [] });
    return;
  }

  logger.error({ err, method: req.method, url: req.originalUrl }, "Unhandled error");

  res.status(500).json({
    success: false,
    message: "Internal server error",
    errors: isProduction ? [] : [{ message: err instanceof Error ? err.message : String(err) }],
  });
};
