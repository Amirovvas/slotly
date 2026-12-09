import { Router } from "express";
import { prisma } from "../config/prisma.js";
import { sendSuccess } from "../utils/response.js";

export const healthRouter = Router();

healthRouter.get("/", (_req, res) => {
  sendSuccess(res, { status: "ok", uptime: process.uptime() });
});

healthRouter.get("/db", async (_req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  sendSuccess(res, { status: "ok", database: "connected" });
});
