// /api/checkout/...  For shoppers (customers and sellers) only.
import { Router } from "express";
import * as checkout from "../controllers/checkout.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { paySchema } from "../validators/checkout.schemas.js";
import { payLimiter } from "../middleware/rateLimit.js";

const router = Router();
router.use(requireAuth, requireRole("CUSTOMER", "SELLER"));

router.post("/pay", payLimiter, validateBody(paySchema), checkout.pay);
router.get("/:checkoutId", checkout.getOne);
router.get("/:checkoutId/invoice", checkout.invoice);

export default router;
