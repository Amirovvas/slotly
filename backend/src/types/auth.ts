import type { MembershipRole, Role } from "../generated/prisma/client.js";

export interface AuthIdentity {
  supabaseUserId: string;
  email: string | undefined;
  fullName?: string;
  phone?: string;
}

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
