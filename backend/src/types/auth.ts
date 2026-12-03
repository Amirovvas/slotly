import type { MembershipRole, Role } from "../generated/prisma/client.js";

/** Verified identity from the Supabase JWT (set by `authenticate`). */
export interface AuthIdentity {
  supabaseUserId: string;
  email: string | undefined;
  /** Profile hints from user_metadata — used only to prefill a new profile, never for authorization. */
  fullName?: string;
  phone?: string;
}

/** Application user resolved from OUR database (set by `loadCurrentUser`). */
export interface CurrentUser {
  id: string;
  supabaseUserId: string;
  email: string;
  fullName: string;
  roles: Role[];
  memberships: { businessId: string; role: MembershipRole }[];
}

declare module "express-serve-static-core" {
  interface Request {
    auth?: AuthIdentity;
    user?: CurrentUser;
  }
}
