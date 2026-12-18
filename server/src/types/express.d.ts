// Adds `req.user` to Express requests. It is set by the requireAuth middleware.
import type { Role } from "../generated/prisma/enums.js";

declare global {
  namespace Express {
    interface Request {
      user?: { id: string; role: Role };
    }
  }
}

export {};
