import { prisma } from "../utils/prisma.js";

// Checks that the database answers a tiny query ("SELECT 1").
export async function checkDatabase(): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch (error) {
    console.error("Database health check failed:", error);
    return false;
  }
}
