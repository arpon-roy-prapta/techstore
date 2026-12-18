// /api/products/...  Public catalog routes (no login needed).
import { Router } from "express";
import * as products from "../controllers/product.controller.js";

const router = Router();

router.get("/", products.list);
router.get("/filters", products.filters);
router.get("/suggest", products.suggest);
router.get("/compare", products.compare); // must come before "/:slug"
router.get("/:slug", products.detail);
router.get("/:slug/reviews", products.reviews);

export default router;
