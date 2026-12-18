// /api/admin/...  Admins only: every route is protected by requireRole("ADMIN").
import { Router } from "express";
import * as sellers from "../controllers/seller.controller.js";
import * as admin from "../controllers/admin.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { sellerDecisionSchema } from "../validators/seller.schemas.js";
import { admin as orders } from "../controllers/order.controller.js";
import { statusUpdateSchema } from "../validators/order.schemas.js";
import { brandSchema, categorySchema, userActiveSchema } from "../validators/admin.schemas.js";

const router = Router();

router.use(requireAuth, requireRole("ADMIN"));

// Overview numbers for the admin dashboard
router.get("/stats", admin.stats);

// Seller applications: approve / reject
router.get("/sellers", sellers.listApplications);
router.patch("/sellers/:id", validateBody(sellerDecisionSchema), sellers.decide);

// Users: list, block / unblock
router.get("/users", admin.listUsers);
router.patch("/users/:id", validateBody(userActiveSchema), admin.setUserActive);

// Categories and brands
router.get("/categories", admin.listCategories);
router.post("/categories", validateBody(categorySchema), admin.createCategory);
router.put("/categories/:id", validateBody(categorySchema), admin.updateCategory);
router.delete("/categories/:id", admin.deleteCategory);
router.get("/brands", admin.listBrands);
router.post("/brands", validateBody(brandSchema), admin.createBrand);
router.put("/brands/:id", validateBody(brandSchema), admin.updateBrand);
router.delete("/brands/:id", admin.deleteBrand);

// Every order on the platform
router.get("/orders", orders.list);
router.get("/orders/:id", orders.getOne);
router.patch("/orders/:id/status", validateBody(statusUpdateSchema), orders.updateStatus);

export default router;
