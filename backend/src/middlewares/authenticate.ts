import type { RequestHandler } from "express";
import { AppError } from "../utils/app-error.js";
import { SESSION_COOKIE, verifySessionToken } from "../utils/session.js";

const sessionToken = (cookies: unknown) => {
  const value = (cookies as Record<string, unknown> | undefined)?.[SESSION_COOKIE];
  return typeof value === "string" && value ? value : undefined;
};

export const authenticate: RequestHandler = (req, _res, next) => {
  const token = sessionToken(req.cookies);
  if (!token) throw AppError.unauthorized();

  const userId = verifySessionToken(token);
  if (!userId) throw AppError.unauthorized("Invalid or expired session");

  req.auth = { userId };
  next();
};

export const optionalAuthenticate: RequestHandler = (req, _res, next) => {
  const token = sessionToken(req.cookies);
  const userId = token ? verifySessionToken(token) : null;
  if (userId) req.auth = { userId };
  next();
};
