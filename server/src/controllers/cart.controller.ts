import type { Request, Response } from "express";
import * as cartService from "../services/cart.service.js";
import * as wishlistService from "../services/wishlist.service.js";
import { getCartCount } from "../services/catalog.service.js";

// GET /api/cart/count -> number of items, for the cart badge
export async function count(req: Request, res: Response) {
  res.json({ count: await getCartCount(req.user!.id) });
}

// POST /api/cart/items { variantId, quantity } -> new cart count
export async function addItem(req: Request, res: Response) {
  const { variantId, quantity } = req.body;
  res.status(201).json(await cartService.addToCart(req.user!.id, variantId, quantity));
}

// GET /api/wishlist/ids
export async function wishlistIds(req: Request, res: Response) {
  res.json({ productIds: await wishlistService.getWishlistIds(req.user!.id) });
}

// POST /api/wishlist { productId }
export async function addToWishlist(req: Request, res: Response) {
  await wishlistService.addToWishlist(req.user!.id, req.body.productId);
  res.status(201).json({ saved: true });
}

// DELETE /api/wishlist/:productId
export async function removeFromWishlist(req: Request, res: Response) {
  await wishlistService.removeFromWishlist(req.user!.id, String(req.params.productId));
  res.status(204).end();
}
