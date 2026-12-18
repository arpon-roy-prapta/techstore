// /api/admin/...  Admins only: every route is protected by requireRole("ADMIN").
import { Router } from "express";
import * as sellers from "../controllers/seller.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { sellerDecisionSchema } from "../validators/seller.schemas.js";
import { admin as orders } from "../controllers/order.controller.js";
import { statusUpdateSchema } from "../validators/order.schemas.js";

const router = Router();

router.use(requireAuth, requireRole("ADMIN"));

router.get("/sellers", sellers.listApplications);
router.patch("/sellers/:id", validateBody(sellerDecisionSchema), sellers.decide);

// Every order on the platform
router.get("/orders", orders.list);
router.get("/orders/:id", orders.getOne);
router.patch("/orders/:id/status", validateBody(statusUpdateSchema), orders.updateStatus);

export default router;
