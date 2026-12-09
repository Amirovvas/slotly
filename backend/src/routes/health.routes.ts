import { Router } from "express";
import { pool } from "../config/db.js";
import { sendSuccess } from "../utils/response.js";

export const healthRouter = Router();

healthRouter.get("/", (_req, res) => {
  sendSuccess(res, { status: "ok", uptime: process.uptime() });
});

healthRouter.get("/db", async (_req, res) => {
  await pool.query("SELECT 1");
  sendSuccess(res, { status: "ok", database: "connected" });
});
