import { z } from "zod";

// GET /api/admin/users?q=&role=&status=&page=
export const userQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  role: z.enum(["ALL", "CUSTOMER", "SELLER", "ADMIN"]).default("ALL"),
  status: z.enum(["all", "active", "blocked"]).default("all"),
  page: z.coerce.number().int().min(1).default(1),
});

// PATCH /api/admin/users/:id { isActive }
export const userActiveSchema = z.object({
  isActive: z.boolean("Choose block or unblock"),
});

const name = z.string("Enter a name").trim().min(2, "Name must be at least 2 characters").max(60, "Keep the name under 60 characters");

// POST / PUT /api/admin/categories
export const categorySchema = z.object({
  name,
  // empty = top-level category
  parentId: z
    .string()
    .trim()
    .optional()
    .transform((v) => v || undefined),
  description: z
    .string()
    .trim()
    .max(300, "Keep the description under 300 characters")
    .optional()
    .transform((v) => v || undefined),
});

// POST / PUT /api/admin/brands
export const brandSchema = z.object({ name });
