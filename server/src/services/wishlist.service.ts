// Wishlist: products a user saved for later.
import { prisma } from "../utils/prisma.js";
import { AppError } from "../utils/AppError.js";

// The ids of the saved products, so pages can show a filled heart
export async function getWishlistIds(userId: string) {
  const items = await prisma.wishlistItem.findMany({ where: { userId }, select: { productId: true } });
  return items.map((i) => i.productId);
}

// Saving twice is fine: upsert does nothing the second time
export async function addToWishlist(userId: string, productId: string) {
  const product = await prisma.product.findUnique({ where: { id: productId }, select: { id: true } });
  if (!product) throw new AppError(404, "Product not found.");
  await prisma.wishlistItem.upsert({
    where: { userId_productId: { userId, productId } },
    update: {},
    create: { userId, productId },
  });
}

export async function removeFromWishlist(userId: string, productId: string) {
  await prisma.wishlistItem.deleteMany({ where: { userId, productId } });
}
