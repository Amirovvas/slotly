import type { RequestHandler } from "express";
import type { z } from "zod";

interface RequestSchemas {
  body?: z.ZodType;
  query?: z.ZodType;
  params?: z.ZodType;
}

declare module "express-serve-static-core" {
  interface Request {
    /** Parsed & validated input. Read from here, never from raw req.body/query. */
    validated: { body?: unknown; query?: unknown; params?: unknown };
  }
}

// Validates request parts with Zod. ZodError is turned into 400 by the error handler.
// (Express 5 makes req.query read-only, so parsed values are stored on req.validated.)
export const validate =
  (schemas: RequestSchemas): RequestHandler =>
  (req, _res, next) => {
    req.validated = {
      body: schemas.body ? schemas.body.parse(req.body) : undefined,
      query: schemas.query ? schemas.query.parse(req.query) : undefined,
      params: schemas.params ? schemas.params.parse(req.params) : undefined,
    };
    next();
  };
