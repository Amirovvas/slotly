import type { MembershipRole, Role } from "./models.js";

export interface AuthIdentity {
  userId: string;
}

export interface CurrentUser {
  id: string;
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
