import { z } from "zod";

// Comma separated list in the URL -> array, e.g. "asus,msi" -> ["asus", "msi"]
const csv = z
  .string()
  .optional()
  .transform((v) => (v ? v.split(",").map((s) => s.trim()).filter(Boolean) : []));

// Query string of GET /api/products and GET /api/products/filters.
// Spec filters are passed as f_<key>=value1,value2 and read separately.
export const productQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.string().trim().max(80).optional(),
  brand: csv,
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  rating: z.coerce.number().min(1).max(5).optional(),
  inStock: z
    .string()
    .optional()
    .transform((v) => v === "1" || v === "true"),
  onSale: z
    .string()
    .optional()
    .transform((v) => v === "1" || v === "true"),
  sort: z.enum(["newest", "price_asc", "price_desc", "rating"]).default("newest"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(48).default(12),
});

export type ProductQuery = z.infer<typeof productQuerySchema>;

// ?page= on its own (reviews list)
export const pageSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
});

// GET /api/products/compare?slugs=a,b,c  (1 to 3 products)
export const compareQuerySchema = z.object({
  slugs: z
    .string({ error: "Choose products to compare" })
    .transform((v) => [...new Set(v.split(",").map((s) => s.trim()).filter(Boolean))])
    .pipe(z.array(z.string().max(200)).min(1, "Choose products to compare").max(3, "You can compare up to 3 products")),
});