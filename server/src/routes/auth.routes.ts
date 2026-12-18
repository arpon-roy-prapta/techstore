import { Router } from "express";
import * as auth from "../controllers/auth.controller.js";
import { validateBody } from "../middleware/validate.js";
import { loginLimiter, registerLimiter } from "../middleware/rateLimit.js";
import { loginSchema, registerSchema } from "../validators/auth.schemas.js";

const router = Router();

router.post("/register", registerLimiter, validateBody(registerSchema), auth.register);
router.post("/login", loginLimiter, validateBody(loginSchema), auth.login);
router.post("/logout", auth.logout);
router.get("/me", auth.me); // works for guests too

export default router;
