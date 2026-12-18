import { z } from "zod";

// POST /api/cart/items
export const addToCartSchema = z.object({
  variantId: z.string().trim().min(1, "Choose a product option"),
  quantity: z.coerce.number().int().min(1, "Quantity must be at least 1").max(10, "You can add at most 10 at a time"),
});

// POST /api/wishlist
export const wishlistSchema = z.object({
  productId: z.string().trim().min(1, "Product is required"),
});

// PATCH /api/cart/items/:id
export const quantitySchema = z.object({
  quantity: z.coerce.number().int().min(1, "Quantity must be at least 1").max(10, "You can buy at most 10 of one item"),
});
