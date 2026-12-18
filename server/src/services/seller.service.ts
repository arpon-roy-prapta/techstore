// "Become a seller" applications and the admin's approve / reject decision.
//
// Flow: customer applies -> SellerProfile with status PENDING
//       admin approves   -> status APPROVED and the user's role becomes SELLER
//       admin rejects    -> status REJECTED (the customer may apply again)
import { prisma } from "../utils/prisma.js";
import { AppError } from "../utils/AppError.js";
import type { SellerStatus } from "../generated/prisma/enums.js";
import type { SellerApplicationInput } from "../validators/seller.schemas.js";

// "Gadget Hub!" -> "gadget-hub"; adds -2, -3 ... if the slug is taken
async function uniqueStoreSlug(storeName: string, ignoreProfileId?: string) {
  const base =
    storeName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "store";
  let slug = base;
  for (let n = 2; ; n++) {
    const taken = await prisma.sellerProfile.findUnique({ where: { slug } });
    if (!taken || taken.id === ignoreProfileId) return slug;
    slug = `${base}-${n}`;
  }
}

export function getMyApplication(userId: string) {
  return prisma.sellerProfile.findUnique({ where: { userId } });
}

export async function applyToSell(userId: string, role: string, data: SellerApplicationInput) {
  if (role !== "CUSTOMER") throw new AppError(400, "Only customer accounts can apply to become a seller.");

  const existing = await prisma.sellerProfile.findUnique({ where: { userId } });
  if (existing && existing.status !== "REJECTED") {
    throw new AppError(409, "You have already applied. Please wait for the admin's decision.");
  }

  const fields = {
    storeName: data.storeName,
    phone: data.phone,
    address: data.address,
    description: data.description ?? null,
    status: "PENDING" as const,
    approvedAt: null,
  };

  // A rejected applicant may apply again: we reuse their old profile row
  if (existing) {
    return prisma.sellerProfile.update({
      where: { id: existing.id },
      data: { ...fields, slug: await uniqueStoreSlug(data.storeName, existing.id) },
    });
  }
  return prisma.sellerProfile.create({
    data: { ...fields, userId, slug: await uniqueStoreSlug(data.storeName) },
  });
}

// ---------------- Admin ----------------

export function listApplications(status?: SellerStatus) {
  return prisma.sellerProfile.findMany({
    where: status ? { status } : undefined,
    orderBy: { createdAt: "desc" },
    take: 100, // newest 100 applications
    include: { user: { select: { id: true, name: true, email: true } } },
  });
}

export async function decideApplication(profileId: string, status: "APPROVED" | "REJECTED") {
  const profile = await prisma.sellerProfile.findUnique({ where: { id: profileId } });
  if (!profile) throw new AppError(404, "Seller application not found.");

  // Both changes happen together or not at all (transaction)
  const [updated] = await prisma.$transaction([
    prisma.sellerProfile.update({
      where: { id: profileId },
      data: { status, approvedAt: status === "APPROVED" ? new Date() : null },
    }),
    prisma.user.update({
      where: { id: profile.userId },
      // Approved -> SELLER. Rejected -> back to CUSTOMER (in case they were a seller before).
      data: { role: status === "APPROVED" ? "SELLER" : "CUSTOMER" },
    }),
  ]);
  return updated;
}
