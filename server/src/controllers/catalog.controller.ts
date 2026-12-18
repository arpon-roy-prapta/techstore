import type { Request, Response } from "express";
import * as catalogService from "../services/catalog.service.js";

// GET /api/categories  (public)
export async function getCategories(_req: Request, res: Response) {
  // Categories rarely change, so let the browser cache them for 5 minutes
  res.set("Cache-Control", "public, max-age=300");
  res.json({ categories: await catalogService.getCategoryTree() });
}
