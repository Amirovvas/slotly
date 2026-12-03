import type { RequestHandler } from "express";
import { currentUser } from "../middlewares/current-user.js";
import { favoriteService } from "../services/favorite.service.js";
import { notificationService } from "../services/notification.service.js";
import { userService } from "../services/user.service.js";
import { sendSuccess } from "../utils/response.js";
import { idParam } from "../validators/common.js";
import { notificationsQuery, updateMeBody } from "../validators/engagement.validators.js";

export const accountController = {
  /** GET /auth/me — identity + application profile (creates the profile on first call). */
  me: (async (req, res) => {
    sendSuccess(res, await userService.getProfile(currentUser(req).id));
  }) satisfies RequestHandler,

  updateMe: (async (req, res) => {
    const body = updateMeBody.parse(req.body);
    sendSuccess(res, await userService.updateProfile(currentUser(req).id, body), "Profile updated");
  }) satisfies RequestHandler,

  listFavorites: (async (req, res) => {
    sendSuccess(res, await favoriteService.list(currentUser(req)));
  }) satisfies RequestHandler,

  addFavorite: (async (req, res) => {
    const { businessId } = idParam("businessId").parse(req.params);
    await favoriteService.add(currentUser(req), businessId as string);
    sendSuccess(res, null, "Added to favorites", 201);
  }) satisfies RequestHandler,

  removeFavorite: (async (req, res) => {
    const { businessId } = idParam("businessId").parse(req.params);
    await favoriteService.remove(currentUser(req), businessId as string);
    sendSuccess(res, null, "Removed from favorites");
  }) satisfies RequestHandler,

  listNotifications: (async (req, res) => {
    const query = notificationsQuery.parse(req.query);
    sendSuccess(res, await notificationService.list(currentUser(req).id, query));
  }) satisfies RequestHandler,

  readNotification: (async (req, res) => {
    const { notificationId } = idParam("notificationId").parse(req.params);
    await notificationService.markRead(currentUser(req).id, notificationId as string);
    sendSuccess(res, null, "Marked as read");
  }) satisfies RequestHandler,

  readAllNotifications: (async (req, res) => {
    sendSuccess(res, await notificationService.markAllRead(currentUser(req).id));
  }) satisfies RequestHandler,
};
