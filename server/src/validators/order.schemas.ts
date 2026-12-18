import { z } from "zod";

const statuses = ["PENDING", "CONFIRMED", "PACKED", "SHIPPED", "DELIVERED", "CANCELLED"] as const;

// GET /api/orders, /api/seller/orders, /api/admin/orders
export const orderQuerySchema = z.object({
  status: z.enum([...statuses, "ALL"]).default("ALL"),
  q: z.string().trim().max(100).optional(), // order number, customer name or product
  page: z.coerce.number().int().min(1).default(1),
});

// PATCH .../orders/:id/status
export const statusUpdateSchema = z.object({
  status: z.enum(statuses, "Choose a valid status"),
  note: z
    .string()
    .trim()
    .max(300, "Keep the note under 300 characters")
    .optional()
    .transform((v) => v || undefined),
});

// POST /api/orders/:id/cancel
export const cancelSchema = z.object({
  reason: z
    .string()
    .trim()
    .max(300, "Keep the reason under 300 characters")
    .optional()
    .transform((v) => v || undefined),
});
