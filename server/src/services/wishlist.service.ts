// Wishlist: products a user saved for later.
import { prisma } from "../utils/prisma.js";
import { AppError } from "../utils/AppError.js";
import { addToCart } from "./cart.service.js";

// The ids of the saved products, so pages can show a filled heart
export async function getWishlistIds(userId: string) {
  const items = await prisma.wishlistItem.findMany({ where: { userId }, select: { productId: true } });
  return items.map((i) => i.productId);
}

// GET /api/wishlist -> saved products, newest first
export async function getWishlist(userId: string) {
  const items = await prisma.wishlistItem.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 100, // newest 100 saved products
    select: {
      createdAt: true,
      product: {
        select: {
          id: true,
          title: true,
          slug: true,
          isActive: true,
          avgRating: true,
          reviewCount: true,
          brand: { select: { name: true } },
          images: { orderBy: { position: "asc" }, take: 1, select: { url: true } },
          variants: { select: { price: true, discountPrice: true, stock: true } },
        },
      },
    },
  });

  return {
    items: items.map(({ product: p, createdAt }) => {
      const cheapest = [...p.variants].sort(
        (a, b) => Number(a.discountPrice ?? a.price) - Number(b.discountPrice ?? b.price),
      )[0];
      return {
        id: p.id,
        title: p.title,
        slug: p.slug,
        brand: p.brand.name,
        image: p.images[0]?.url ?? null,
        price: Number(cheapest?.price ?? 0),
        salePrice: cheapest?.discountPrice != null ? Number(cheapest.discountPrice) : null,
        hasVariants: p.variants.length > 1,
        rating: p.avgRating,
        reviewCount: p.reviewCount,
        inStock: p.isActive && p.variants.some((v) => v.stock > 0),
        available: p.isActive,
        savedAt: createdAt,
      };
    }),
  };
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

// POST /api/wishlist/:productId/move-to-cart
// Adds 1 of the product's main option (or the first option in stock) to the
// cart, then removes it from the wishlist.
export async function moveToCart(userId: string, productId: string) {
  const saved = await prisma.wishlistItem.findUnique({ where: { userId_productId: { userId, productId } } });
  if (!saved) throw new AppError(404, "This product is not in your wishlist.");

  const variants = await prisma.productVariant.findMany({
    where: { productId, stock: { gt: 0 }, product: { isActive: true } },
    orderBy: [{ isDefault: "desc" }, { price: "asc" }],
    select: { id: true, name: true },
    take: 1,
  });
  if (variants.length === 0) throw new AppError(400, "This product is out of stock right now.");

  const { count } = await addToCart(userId, variants[0].id, 1);
  await removeFromWishlist(userId, productId);
  return { count, variantName: variants[0].name };
}
