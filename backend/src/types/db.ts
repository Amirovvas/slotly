import type { Prisma, PrismaClient } from "../generated/prisma/client.js";

/** Either the root client or an interactive-transaction client. Repositories accept both. */
export type Db = PrismaClient | Prisma.TransactionClient;
