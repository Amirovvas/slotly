import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { allowedOrigins } from "./config/env.js";
import { logger } from "./config/logger.js";
import { errorHandler, notFoundHandler } from "./middlewares/error-handler.js";
import { apiRateLimiter } from "./middlewares/rate-limit.js";
import { uploadController } from "./controllers/upload.controller.js";
import { apiRouter } from "./routes/index.js";

export function createApp() {
  const app = express();

  app.set("trust proxy", 1);
  app.disable("x-powered-by");

  app.use(helmet());
  app.use(
    cors({
      origin: allowedOrigins,
      credentials: true,
      methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type"],
    }),
  );
  app.use(pinoHttp({ logger }));
  app.use(cookieParser());

  app.use("/api/v1/uploads", express.raw({ type: ["image/*", "application/octet-stream"], limit: "5mb" }));
  app.use(express.json({ limit: "100kb" }));
  app.get("/api/v1/images/:id", uploadController.image);
  app.use("/api/v1", apiRateLimiter, apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
