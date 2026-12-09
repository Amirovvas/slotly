import type { RequestHandler } from "express";
import type { z } from "zod";

interface RequestSchemas {
  body?: z.ZodType;
  query?: z.ZodType;
  params?: z.ZodType;
}

declare module "express-serve-static-core" {
  interface Request {
    validated: { body?: unknown; query?: unknown; params?: unknown };
  }
}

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
