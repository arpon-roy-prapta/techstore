// Saved delivery addresses. Every query includes userId, so a user can only
// ever see or change their own addresses.
import { prisma } from "../utils/prisma.js";
import { AppError } from "../utils/AppError.js";
import type { AddressInput } from "../validators/user.schemas.js";

export function listAddresses(userId: string) {
  return prisma.address.findMany({
    where: { userId },
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
  });
}

async function findOwnAddress(userId: string, addressId: string) {
  const address = await prisma.address.findFirst({ where: { id: addressId, userId } });
  if (!address) throw new AppError(404, "Address not found.");
  return address;
}

export async function createAddress(userId: string, data: AddressInput) {
  // The first address a user saves becomes the default automatically
  const count = await prisma.address.count({ where: { userId } });
  const isDefault = data.isDefault || count === 0;

  return prisma.$transaction(async (tx) => {
    if (isDefault) await tx.address.updateMany({ where: { userId }, data: { isDefault: false } });
    return tx.address.create({ data: { ...data, isDefault, userId } });
  });
}

export async function updateAddress(userId: string, addressId: string, data: AddressInput) {
  const existing = await findOwnAddress(userId, addressId);
  // Un-ticking "default" on the default address is ignored: there must always be one
  const isDefault = data.isDefault || existing.isDefault;

  return prisma.$transaction(async (tx) => {
    if (isDefault) await tx.address.updateMany({ where: { userId }, data: { isDefault: false } });
    return tx.address.update({
      where: { id: addressId },
      data: { ...data, line2: data.line2 ?? null, state: data.state ?? null, isDefault },
    });
  });
}

export async function setDefaultAddress(userId: string, addressId: string) {
  await findOwnAddress(userId, addressId);
  await prisma.$transaction([
    prisma.address.updateMany({ where: { userId }, data: { isDefault: false } }),
    prisma.address.update({ where: { id: addressId }, data: { isDefault: true } }),
  ]);
}

export async function deleteAddress(userId: string, addressId: string) {
  const address = await findOwnAddress(userId, addressId);
  await prisma.address.delete({ where: { id: addressId } });

  // If the default was deleted, make the oldest remaining address the default
  if (address.isDefault) {
    const next = await prisma.address.findFirst({ where: { userId }, orderBy: { createdAt: "asc" } });
    if (next) await prisma.address.update({ where: { id: next.id }, data: { isDefault: true } });
  }
}
