// /api/products/...  Public catalog routes (no login needed),
// plus writing reviews (logged-in shoppers with a delivered order).
import { Router } from "express";
import * as products from "../controllers/product.controller.js";
import * as reviews from "../controllers/review.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { reviewSchema } from "../validators/review.schemas.js";

const router = Router();

router.get("/", products.list);
router.get("/filters", products.filters);
router.get("/suggest", products.suggest);
router.get("/compare", products.compare); // must come before "/:slug"
router.get("/:slug", products.detail);
router.get("/:slug/reviews", products.reviews);

// Writing reviews: shoppers only (customers, and sellers who bought something)
const shopper = [requireAuth, requireRole("CUSTOMER", "SELLER")];
router.get("/:slug/my-review", shopper, reviews.mine);
router.put("/:slug/review", shopper, validateBody(reviewSchema), reviews.save);
router.delete("/:slug/review", shopper, reviews.remove);

export default router;
