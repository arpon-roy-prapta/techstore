// Prisma CLI settings (migrate, studio, generate).
// The CLI uses the DIRECT (non-pooled) Neon URL because migrations need a
// direct connection. The running app uses the pooled DATABASE_URL instead
// (see src/utils/prisma.ts).
import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    // `prisma db seed` runs this command (demo data, safe to re-run)
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL,
  },
});
