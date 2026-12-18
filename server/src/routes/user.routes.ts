// /api/users/me/...  Every route here needs a logged-in user (any role).
import { Router } from "express";
import * as users from "../controllers/user.controller.js";
import { requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { passwordLimiter } from "../middleware/rateLimit.js";
import { addressSchema, changePasswordSchema, updateProfileSchema } from "../validators/user.schemas.js";

const router = Router();

router.use(requireAuth);

router.patch("/me", validateBody(updateProfileSchema), users.updateProfile);
router.patch("/me/password", passwordLimiter, validateBody(changePasswordSchema), users.changePassword);

router.get("/me/addresses", users.listAddresses);
router.post("/me/addresses", validateBody(addressSchema), users.createAddress);
router.put("/me/addresses/:id", validateBody(addressSchema), users.updateAddress);
router.patch("/me/addresses/:id/default", users.setDefaultAddress);
router.delete("/me/addresses/:id", users.deleteAddress);

export default router;
