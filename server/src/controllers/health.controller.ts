import type { Request, Response } from "express";
import { checkDatabase } from "../services/health.service.js";

// GET /api/health
// 200 = API and database are fine, 503 = API runs but the database is down.
export async function getHealth(_req: Request, res: Response) {
  const databaseOk = await checkDatabase();

  res.status(databaseOk ? 200 : 503).json({
    status: databaseOk ? "ok" : "degraded",
    api: "up",
    database: databaseOk ? "connected" : "unreachable",
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
}
