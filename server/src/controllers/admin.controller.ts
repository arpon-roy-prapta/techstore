// Admin panel endpoints: overview stats, users, categories and brands.
import type { Request, Response } from "express";
import * as adminService from "../services/admin.service.js";
import { adminStats } from "../services/stats.service.js";
import { userQuerySchema } from "../validators/admin.schemas.js";

// GET /api/admin/stats
export async function stats(_req: Request, res: Response) {
  res.json(await adminStats());
}

// ---- Users ----
export async function listUsers(req: Request, res: Response) {
  res.json(await adminService.listUsers(userQuerySchema.parse(req.query)));
}
export async function setUserActive(req: Request, res: Response) {
  res.json({ user: await adminService.setUserActive(req.user!.id, String(req.params.id), req.body.isActive) });
}

// ---- Categories ----
export async function listCategories(_req: Request, res: Response) {
  res.json({ categories: await adminService.listCategories() });
}
export async function createCategory(req: Request, res: Response) {
  res.status(201).json({ category: await adminService.createCategory(req.body) });
}
export async function updateCategory(req: Request, res: Response) {
  res.json({ category: await adminService.updateCategory(String(req.params.id), req.body) });
}
export async function deleteCategory(req: Request, res: Response) {
  await adminService.deleteCategory(String(req.params.id));
  res.status(204).end();
}

// ---- Brands ----
export async function listBrands(_req: Request, res: Response) {
  res.json({ brands: await adminService.listBrands() });
}
export async function createBrand(req: Request, res: Response) {
  res.status(201).json({ brand: await adminService.createBrand(req.body.name) });
}
export async function updateBrand(req: Request, res: Response) {
  res.json({ brand: await adminService.updateBrand(String(req.params.id), req.body.name) });
}
export async function deleteBrand(req: Request, res: Response) {
  await adminService.deleteBrand(String(req.params.id));
  res.status(204).end();
}
