import type { RequestHandler } from "express";
import type { Role } from "../generated/prisma/client.js";
import { userService } from "../services/user.service.js";
import { AppError } from "../utils/app-error.js";
import { authenticate } from "./authenticate.js";

/** After `authenticate`: resolve (or create) the application user and their roles from OUR database. */
export const loadCurrentUser: RequestHandler = async (req, _res, next) => {
  if (!req.auth) throw AppError.unauthorized();
  req.user = await userService.syncFromIdentity(req.auth);
  next();
};

/** Optional variant for public endpoints. */
export const loadCurrentUserIfAny: RequestHandler = async (req, _res, next) => {
  if (req.auth) req.user = await userService.syncFromIdentity(req.auth);
  next();
};

/** Shorthand: verified token + loaded user. */
export const requireAuth: RequestHandler[] = [authenticate, loadCurrentUser];

/** Global role gate. Resource-level checks (ownership, membership) still happen in services. */
export const requireRole =
  (...roles: Role[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) throw AppError.unauthorized();
    if (!roles.some((role) => req.user!.roles.includes(role))) throw AppError.forbidden();
    next();
  };

/** For controllers: the authenticated user (guaranteed by requireAuth). */
export const currentUser = (req: Parameters<RequestHandler>[0]) => {
  if (!req.user) throw AppError.unauthorized();
  return req.user;
};
