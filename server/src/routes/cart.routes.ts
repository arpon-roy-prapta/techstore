// /api/cart/... and /api/wishlist/...  Shopping is for customers and sellers
// (admins run the platform and don't buy).
import { Router } from "express";
import * as cart from "../controllers/cart.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { addToCartSchema, wishlistSchema } from "../validators/cart.schemas.js";

const shoppers = [requireAuth, requireRole("CUSTOMER", "SELLER")];

export const cartRouter = Router();
cartRouter.get("/count", requireAuth, cart.count);
cartRouter.post("/items", ...shoppers, validateBody(addToCartSchema), cart.addItem);

export const wishlistRouter = Router();
wishlistRouter.get("/ids", ...shoppers, cart.wishlistIds);
wishlistRouter.post("/", ...shoppers, validateBody(wishlistSchema), cart.addToWishlist);
wishlistRouter.delete("/:productId", ...shoppers, cart.removeFromWishlist);
