// Everything about user accounts: the safe "public" shape, profile and password.
import { prisma } from "../utils/prisma.js";
import { AppError } from "../utils/AppError.js";
import { checkPassword, hashPassword } from "../utils/password.js";
import type { ChangePasswordInput, UpdateProfileInput } from "../validators/user.schemas.js";

// The fields we send to the browser. passwordHash is NEVER included.
export const publicUserSelect = {
  id: true,
  email: true,
  name: true,
  phone: true,
  avatarUrl: true,
  role: true,
  createdAt: true,
  sellerProfile: { select: { id: true, storeName: true, slug: true, status: true } },
} as const;

// Active user by id, or null (used by GET /api/auth/me)
export function findPublicUser(userId: string) {
  return prisma.user.findFirst({ where: { id: userId, isActive: true }, select: publicUserSelect });
}

export async function getPublicUser(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: publicUserSelect });
  if (!user) throw new AppError(404, "User not found.");
  return user;
}

export function updateProfile(userId: string, data: UpdateProfileInput) {
  return prisma.user.update({
    where: { id: userId },
    data: { name: data.name, phone: data.phone ?? null },
    select: publicUserSelect,
  });
}

export async function changePassword(userId: string, data: ChangePasswordInput) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });

  const ok = await checkPassword(data.currentPassword, user.passwordHash);
  if (!ok) throw new AppError(400, "Your current password is incorrect.");

  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: await hashPassword(data.newPassword) },
  });
}
