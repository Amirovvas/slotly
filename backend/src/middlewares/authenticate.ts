import type { RequestHandler } from "express";
import { supabase } from "../config/supabase.js";
import type { AuthIdentity } from "../types/auth.js";
import { AppError } from "../utils/app-error.js";

export type TokenVerifier = (token: string) => Promise<AuthIdentity | null>;

/**
 * Verifies a Supabase access token. getClaims() checks asymmetric JWTs locally
 * against the project JWKS and falls back to the Auth server for legacy secrets.
 */
export const verifySupabaseToken: TokenVerifier = async (token) => {
  const { data, error } = await supabase.auth.getClaims(token);
  if (error || !data?.claims.sub) return null;

  const claims = data.claims as Record<string, unknown> & { sub: string };
  const metadata = (claims.user_metadata ?? {}) as Record<string, unknown>;
  return {
    supabaseUserId: claims.sub,
    email: typeof claims.email === "string" ? claims.email : undefined,
    fullName: typeof metadata.full_name === "string" ? metadata.full_name : undefined,
    phone: typeof metadata.phone === "string" ? metadata.phone : undefined,
  };
};

const verifier: TokenVerifier = verifySupabaseToken;

const extractBearer = (header: string | undefined) =>
  header?.startsWith("Bearer ") ? header.slice(7).trim() || undefined : undefined;

/** Requires a valid `Authorization: Bearer <supabase access token>`. */
export const authenticate: RequestHandler = async (req, _res, next) => {
  const token = extractBearer(req.headers.authorization);
  if (!token) throw AppError.unauthorized();

  const identity = await verifier(token);
  if (!identity) throw AppError.unauthorized("Invalid or expired token");

  req.auth = identity;
  next();
};

/** Same as authenticate, but anonymous requests pass through (public endpoints that personalise when signed in). */
export const optionalAuthenticate: RequestHandler = async (req, _res, next) => {
  const token = extractBearer(req.headers.authorization);
  if (token) {
    const identity = await verifier(token);
    if (!identity) throw AppError.unauthorized("Invalid or expired token");
    req.auth = identity;
  }
  next();
};
