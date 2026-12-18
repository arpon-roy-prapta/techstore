// One shared Prisma client for the whole server.
// Prisma 7 talks to PostgreSQL through a "driver adapter" (the pg library).
// At runtime we use the pooled Neon URL (DATABASE_URL).
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";
import { env } from "../config/env.js";

const adapter = new PrismaPg({ connectionString: env.DATABASE_URL });

export const prisma = new PrismaClient({ adapter });
