import type { RequestHandler } from "express";
import type { Role } from "../types/models.js";
import { userService } from "../services/user.service.js";
import { AppError } from "../utils/app-error.js";
import { authenticate } from "./authenticate.js";

export const loadCurrentUser: RequestHandler = async (req, _res, next) => {
  if (!req.auth) throw AppError.unauthorized();
  req.user = await userService.loadCurrentUser(req.auth.userId);
  next();
};

export const loadCurrentUserIfAny: RequestHandler = async (req, _res, next) => {
  if (req.auth) req.user = await userService.loadCurrentUser(req.auth.userId).catch(() => undefined);
  next();
};

export const requireAuth: RequestHandler[] = [authenticate, loadCurrentUser];

export const requireRole =
  (...roles: Role[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) throw AppError.unauthorized();
    if (!roles.some((role) => req.user!.roles.includes(role))) throw AppError.forbidden();
    next();
  };

export const currentUser = (req: Parameters<RequestHandler>[0]) => {
  if (!req.user) throw AppError.unauthorized();
  return req.user;
};
