// GET /api/seller/stats -> total sales, orders, best sellers and a 30-day chart
import type { Request, Response } from "express";
import { getSellerId } from "../services/sellerProduct.service.js";
import { sellerStats } from "../services/stats.service.js";

export async function salesStats(req: Request, res: Response) {
  res.json(await sellerStats(await getSellerId(req.user!.id)));
}