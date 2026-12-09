import type { RequestHandler } from "express";
import { currentUser } from "../middlewares/current-user.js";
import { authService } from "../services/auth.service.js";
import { userService } from "../services/user.service.js";
import { sendSuccess } from "../utils/response.js";
import { clearSessionCookie, setSessionCookie } from "../utils/session.js";
import { changePasswordBody, loginBody, registerBody } from "../validators/auth.validators.js";

export const authController = {
  register: (async (req, res) => {
    const body = registerBody.parse(req.body);
    const user = await authService.register(body);
    setSessionCookie(res, user.id);
    sendSuccess(res, await userService.getProfile(user.id), "Account created", 201);
  }) satisfies RequestHandler,

  login: (async (req, res) => {
    const { email, password } = loginBody.parse(req.body);
    const userId = await authService.login(email, password);
    setSessionCookie(res, userId);
    sendSuccess(res, await userService.getProfile(userId), "Signed in");
  }) satisfies RequestHandler,

  logout: ((_req, res) => {
    clearSessionCookie(res);
    sendSuccess(res, null, "Signed out");
  }) satisfies RequestHandler,

  changePassword: (async (req, res) => {
    const { currentPassword, newPassword } = changePasswordBody.parse(req.body);
    await authService.changePassword(currentUser(req).id, currentPassword, newPassword);
    sendSuccess(res, null, "Password changed");
  }) satisfies RequestHandler,
};
