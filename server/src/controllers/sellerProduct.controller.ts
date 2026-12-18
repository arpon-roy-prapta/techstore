import type { Request, Response } from "express";
import * as service from "../services/sellerProduct.service.js";
import { uploadImage } from "../utils/cloudinary.js";
import { AppError } from "../utils/AppError.js";
import { looksLikeImage } from "../middleware/upload.js";
import { sellerProductQuerySchema } from "../validators/sellerProduct.schemas.js";

// Every handler first finds the logged-in seller's profile; the service then
// only touches products that belong to that seller.
const sellerOf = (req: Request) => service.getSellerId(req.user!.id);

// GET /api/seller/dashboard
export async function dashboard(req: Request, res: Response) {
  res.json(await service.getDashboard(await sellerOf(req)));
}

// GET /api/seller/form-options
export async function formOptions(req: Request, res: Response) {
  await sellerOf(req);
  res.json(await service.getFormOptions());
}

// GET /api/seller/products?q=&filter=&page=
export async function list(req: Request, res: Response) {
  const query = sellerProductQuerySchema.parse(req.query);
  res.json(await service.listProducts(await sellerOf(req), query));
}

// GET /api/seller/products/:id
export async function getOne(req: Request, res: Response) {
  res.json({ product: await service.getProduct(await sellerOf(req), String(req.params.id)) });
}

// POST /api/seller/products
export async function create(req: Request, res: Response) {
  res.status(201).json({ product: await service.createProduct(await sellerOf(req), req.body) });
}

// PUT /api/seller/products/:id
export async function update(req: Request, res: Response) {
  res.json({ product: await service.updateProduct(await sellerOf(req), String(req.params.id), req.body) });
}

// DELETE /api/seller/products/:id
export async function remove(req: Request, res: Response) {
  res.json(await service.deleteProduct(await sellerOf(req), String(req.params.id)));
}

// GET /api/seller/stock?q=&filter=
export async function stock(req: Request, res: Response) {
  const { q, filter } = sellerProductQuerySchema.parse(req.query);
  res.json(await service.listStock(await sellerOf(req), { q, filter }));
}

// PATCH /api/seller/variants/:id/stock { stock }
export async function updateStock(req: Request, res: Response) {
  res.json({ variant: await service.updateStock(await sellerOf(req), String(req.params.id), req.body.stock) });
}

// POST /api/seller/uploads (multipart, field "images") -> [{ url, publicId }]
export async function upload(req: Request, res: Response) {
  await sellerOf(req);
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  if (files.length === 0) throw new AppError(400, "Choose at least one image.");
  for (const file of files) {
    if (!looksLikeImage(file.buffer)) throw new AppError(400, `"${file.originalname}" is not a real image file.`);
  }
  // Upload them one after another to keep memory use low
  const images = [];
  for (const file of files) images.push(await uploadImage(file.buffer));
  res.status(201).json({ images });
}
