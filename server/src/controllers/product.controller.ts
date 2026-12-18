import type { Request, Response } from "express";
import * as productService from "../services/product.service.js";
import { compareQuerySchema, pageSchema, productQuerySchema } from "../validators/product.schemas.js";

// Reads spec filters from the query string: f_ram_gb=16,32 -> { ram_gb: ["16", "32"] }
function readSpecFilters(query: Request["query"]): productService.SpecSelection {
  const specs: productService.SpecSelection = {};
  for (const [name, raw] of Object.entries(query)) {
    if (!name.startsWith("f_") || typeof raw !== "string") continue;
    const values = raw.split(",").map((v) => v.trim()).filter(Boolean).slice(0, 20);
    if (values.length) specs[name.slice(2)] = values;
  }
  return specs;
}

// GET /api/products?q=&category=&brand=&minPrice=&maxPrice=&rating=&inStock=&sort=&page=&f_<spec>=
export async function list(req: Request, res: Response) {
  const query = productQuerySchema.parse(req.query);
  res.json(await productService.listProducts(query, readSpecFilters(req.query)));
}

// GET /api/products/filters?category=&q=
export async function filters(req: Request, res: Response) {
  const { category, q } = productQuerySchema.parse(req.query);
  res.set("Cache-Control", "public, max-age=60");
  res.json(await productService.getFilterOptions(category, q));
}

// GET /api/products/suggest?q=
export async function suggest(req: Request, res: Response) {
  const q = String(req.query.q ?? "").trim().slice(0, 100);
  if (q.length < 2) {
    res.json({ products: [], brands: [], categories: [] });
    return;
  }
  res.json(await productService.suggest(q));
}

// GET /api/home
export async function home(_req: Request, res: Response) {
  res.set("Cache-Control", "public, max-age=60");
  res.json(await productService.getHomeData());
}

// GET /api/products/:slug -> product page data
export async function detail(req: Request, res: Response) {
  res.json(await productService.getProductDetail(String(req.params.slug)));
}

// GET /api/products/:slug/reviews?page=
export async function reviews(req: Request, res: Response) {
  const { page } = pageSchema.parse(req.query);
  res.json(await productService.getReviews(String(req.params.slug), page));
}

// GET /api/products/compare?slugs=a,b,c
export async function compare(req: Request, res: Response) {
  const { slugs } = compareQuerySchema.parse(req.query);
  res.json(await productService.compareProducts(slugs));
}