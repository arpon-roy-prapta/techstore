// All API routes are mounted here under /api.
// New features add one line each, e.g. router.use("/products", productRoutes).
import { Router } from "express";
import healthRoutes from "./health.routes.js";
import authRoutes from "./auth.routes.js";
import userRoutes from "./user.routes.js";
import sellerRoutes from "./seller.routes.js";
import adminRoutes from "./admin.routes.js";
import productRoutes from "./product.routes.js";
import { cartRouter, wishlistRouter } from "./cart.routes.js";
import checkoutRoutes from "./checkout.routes.js";
import orderRoutes from "./order.routes.js";
import chatRoutes from "./chat.routes.js";
import { getCategories } from "../controllers/catalog.controller.js";
import { home } from "../controllers/product.controller.js";

const router = Router();

router.use("/health", healthRoutes);
router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/seller", sellerRoutes);
router.use("/admin", adminRoutes);
router.use("/products", productRoutes);
router.get("/home", home);
router.use("/cart", cartRouter);
router.use("/wishlist", wishlistRouter);
router.use("/checkout", checkoutRoutes);
router.use("/orders", orderRoutes);
router.use("/chat", chatRoutes);

// Navbar data
router.get("/categories", getCategories);

export default router;
