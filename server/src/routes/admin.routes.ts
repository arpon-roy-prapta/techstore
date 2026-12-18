// /api/admin/...  Admins only: every route is protected by requireRole("ADMIN").
import { Router } from "express";
import * as sellers from "../controllers/seller.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { sellerDecisionSchema } from "../validators/seller.schemas.js";

const router = Router();

router.use(requireAuth, requireRole("ADMIN"));

router.get("/sellers", sellers.listApplications);
router.patch("/sellers/:id", validateBody(sellerDecisionSchema), sellers.decide);

export default router;
