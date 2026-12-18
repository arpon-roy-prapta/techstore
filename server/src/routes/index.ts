// All API routes are mounted here under /api.
// New features add one line each, e.g. router.use("/products", productRoutes).
import { Router } from "express";
import healthRoutes from "./health.routes.js";

const router = Router();

router.use("/health", healthRoutes);

export default router;
