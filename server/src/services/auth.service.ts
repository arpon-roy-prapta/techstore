// Register and log in. Cookies are handled by the controller; this file only
// deals with the database and passwords.
import { prisma } from "../utils/prisma.js";
import { AppError } from "../utils/AppError.js";
import { checkPassword, hashPassword } from "../utils/password.js";
import { publicUserSelect } from "./user.service.js";
import type { LoginInput, RegisterInput } from "../validators/auth.schemas.js";

export async function register(data: RegisterInput) {
  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) throw new AppError(409, "An account with this email already exists.");

  // Every new account is a CUSTOMER with an empty cart.
  // Sellers apply later from "Become a seller"; admins are never created here.
  return prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      phone: data.phone,
      passwordHash: await hashPassword(data.password),
      role: "CUSTOMER",
      cart: { create: {} },
    },
    select: publicUserSelect,
  });
}

export async function login(data: LoginInput) {
  const user = await prisma.user.findUnique({ where: { email: data.email } });

  // Same message for "no such email" and "wrong password", so attackers
  // cannot find out which emails have accounts.
  const valid = user ? await checkPassword(data.password, user.passwordHash) : false;
  if (!user || !valid) throw new AppError(401, "Invalid email or password.");

  if (!user.isActive) throw new AppError(403, "This account has been blocked. Please contact support.");

  return prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: publicUserSelect });
}
