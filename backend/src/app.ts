import cors from "cors";
import express from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { allowedOrigins } from "./config/env.js";
import { logger } from "./config/logger.js";
import { errorHandler, notFoundHandler } from "./middlewares/error-handler.js";
import { apiRateLimiter } from "./middlewares/rate-limit.js";
import { apiRouter } from "./routes/index.js";

export function createApp() {
  const app = express();

  // Behind Render/Railway proxy — needed for correct client IPs in rate limiting.
  app.set("trust proxy", 1);
  app.disable("x-powered-by");

  app.use(helmet());
  app.use(
    cors({
      origin: allowedOrigins,
      credentials: true,
      methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
    }),
  );
  app.use(pinoHttp({ logger }));

  // Image uploads arrive as the raw request body (validated by magic bytes in the service).
  app.use("/api/v1/uploads", express.raw({ type: ["image/*", "application/octet-stream"], limit: "5mb" }));
  app.use(express.json({ limit: "100kb" }));
  app.use("/api/v1", apiRateLimiter, apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
