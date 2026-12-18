// /api/orders/...  A shopper's own orders (customers, and sellers who bought something).
import { Router } from "express";
import { customer } from "../controllers/order.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { cancelSchema } from "../validators/order.schemas.js";

const router = Router();
router.use(requireAuth, requireRole("CUSTOMER", "SELLER"));

router.get("/", customer.list);
router.get("/:id", customer.getOne);
router.post("/:id/cancel", validateBody(cancelSchema), customer.cancel);

export default router;
