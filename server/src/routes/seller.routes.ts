// /api/seller/...
// - "Become a seller" for customers
// - Product management for approved sellers (only their own products)
import { Router } from "express";
import * as sellers from "../controllers/seller.controller.js";
import * as products from "../controllers/sellerProduct.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { imageUpload } from "../middleware/upload.js";
import { uploadLimiter } from "../middleware/rateLimit.js";
import { sellerApplicationSchema } from "../validators/seller.schemas.js";
import { productSchema, stockSchema } from "../validators/sellerProduct.schemas.js";
import { seller as orders } from "../controllers/order.controller.js";
import { statusUpdateSchema } from "../validators/order.schemas.js";
import { salesStats } from "../controllers/sellerStats.controller.js";

const router = Router();

router.use(requireAuth);

router.get("/application", sellers.getMyApplication);
router.post("/apply", requireRole("CUSTOMER"), validateBody(sellerApplicationSchema), sellers.apply);

// Everything below is for sellers only
const seller = requireRole("SELLER");

router.get("/dashboard", seller, products.dashboard);
router.get("/stats", seller, salesStats); // sales numbers + 30-day chart
router.get("/form-options", seller, products.formOptions);
router.get("/products", seller, products.list);
router.post("/products", seller, validateBody(productSchema), products.create);
router.get("/products/:id", seller, products.getOne);
router.put("/products/:id", seller, validateBody(productSchema), products.update);
router.delete("/products/:id", seller, products.remove);
router.get("/stock", seller, products.stock);
router.patch("/variants/:id/stock", seller, validateBody(stockSchema), products.updateStock);
router.post("/uploads", seller, uploadLimiter, imageUpload, products.upload);

// Orders for this seller's shop
router.get("/orders", seller, orders.list);
router.get("/orders/:id", seller, orders.getOne);
router.patch("/orders/:id/status", seller, validateBody(statusUpdateSchema), orders.updateStatus);

export default router;
