// All API routes are mounted here under /api.
// New features add one line each, e.g. router.use("/products", productRoutes).
import { Router } from "express";
import healthRoutes from "./health.routes.js";
import authRoutes from "./auth.routes.js";
import userRoutes from "./user.routes.js";
import sellerRoutes from "./seller.routes.js";
import adminRoutes from "./admin.routes.js";
import productRoutes from "./product.routes.js";
import { getCartCount, getCategories } from "../controllers/catalog.controller.js";
import { home } from "../controllers/product.controller.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.use("/health", healthRoutes);
router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/seller", sellerRoutes);
router.use("/admin", adminRoutes);
router.use("/products", productRoutes);
router.get("/home", home);

// Navbar data
router.get("/categories", getCategories);
router.get("/cart/count", requireAuth, getCartCount);

export default router;
