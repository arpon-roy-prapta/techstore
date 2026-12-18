// /api/cart/... and /api/wishlist/...  Shopping is for customers and sellers
// (admins run the platform and don't buy). Every route works on the
// logged-in user's own cart / wishlist only.
import { Router } from "express";
import * as cart from "../controllers/cart.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { addToCartSchema, quantitySchema, wishlistSchema } from "../validators/cart.schemas.js";

const shoppers = [requireAuth, requireRole("CUSTOMER", "SELLER")];

export const cartRouter = Router();
cartRouter.get("/count", requireAuth, cart.count);
cartRouter.get("/", ...shoppers, cart.getCart);
cartRouter.post("/items", ...shoppers, validateBody(addToCartSchema), cart.addItem);
cartRouter.patch("/items/:id", ...shoppers, validateBody(quantitySchema), cart.updateItem);
cartRouter.delete("/items/:id", ...shoppers, cart.removeItem);

export const wishlistRouter = Router();
wishlistRouter.get("/", ...shoppers, cart.wishlist);
wishlistRouter.get("/ids", ...shoppers, cart.wishlistIds);
wishlistRouter.post("/", ...shoppers, validateBody(wishlistSchema), cart.addToWishlist);
wishlistRouter.post("/:productId/move-to-cart", ...shoppers, cart.moveToCart);
wishlistRouter.delete("/:productId", ...shoppers, cart.removeFromWishlist);
