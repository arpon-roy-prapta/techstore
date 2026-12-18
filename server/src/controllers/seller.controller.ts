import type { Request, Response } from "express";
import { z } from "zod";
import * as sellerService from "../services/seller.service.js";

// GET /api/seller/application  -> the user's own application (or null)
export async function getMyApplication(req: Request, res: Response) {
  res.json({ application: await sellerService.getMyApplication(req.user!.id) });
}

// POST /api/seller/apply  { storeName, phone, address, description? }
export async function apply(req: Request, res: Response) {
  const application = await sellerService.applyToSell(req.user!.id, req.user!.role, req.body);
  res.status(201).json({ application });
}

// GET /api/admin/sellers?status=PENDING   (admin only)
const statusQuery = z.enum(["PENDING", "APPROVED", "REJECTED", "SUSPENDED"]).optional();

export async function listApplications(req: Request, res: Response) {
  const status = statusQuery.parse(req.query.status || undefined);
  res.json({ sellers: await sellerService.listApplications(status) });
}

// PATCH /api/admin/sellers/:id  { status: "APPROVED" | "REJECTED" }   (admin only)
export async function decide(req: Request<{ id: string }>, res: Response) {
  const seller = await sellerService.decideApplication(req.params.id, req.body.status);
  res.json({ seller });
}
