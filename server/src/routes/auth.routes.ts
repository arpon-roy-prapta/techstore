import { Router } from "express";
import * as auth from "../controllers/auth.controller.js";
import { requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { loginLimiter } from "../middleware/rateLimit.js";
import { loginSchema, registerSchema } from "../validators/auth.schemas.js";

const router = Router();

router.post("/register", validateBody(registerSchema), auth.register);
router.post("/login", loginLimiter, validateBody(loginSchema), auth.login);
router.post("/logout", auth.logout);
router.get("/me", requireAuth, auth.me);

export default router;
