// /api/seller/...  "Become a seller" for customers.
import { Router } from "express";
import * as sellers from "../controllers/seller.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { sellerApplicationSchema } from "../validators/seller.schemas.js";

const router = Router();

router.use(requireAuth);

router.get("/application", sellers.getMyApplication);
router.post("/apply", requireRole("CUSTOMER"), validateBody(sellerApplicationSchema), sellers.apply);

export default router;
