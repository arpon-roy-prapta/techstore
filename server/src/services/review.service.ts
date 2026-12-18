// Product reviews.
//
// Rule: only a shopper who has a DELIVERED order containing the product may
// review it (one review per person per product; they can edit or delete it).
// Every review shown on the site is marked "Verified purchase" when the
// reviewer bought the product.
//
// After any change, the product's cached avgRating and reviewCount are
// recalculated, so catalog filters and sorting by rating stay correct.
import type { Prisma } from "../generated/prisma/client.js";
import { prisma } from "../utils/prisma.js";
import { AppError } from "../utils/AppError.js";
import { clearCache } from "../utils/cache.js";
import type { ReviewInput } from "../validators/review.schemas.js";

// Has this user received this product in a delivered order?
export async function hasDeliveredPurchase(userId: string, productId: string) {
  const item = await prisma.orderItem.findFirst({
    where: { productId, order: { customerId: userId, status: "DELIVERED" } },
    select: { id: true },
  });
  return !!item;
}

// Which of these users bought the product (for the "Verified purchase" badge)
export async function verifiedBuyers(productId: string, userIds: string[]) {
  if (userIds.length === 0) return new Set<string>();
  const orders = await prisma.order.findMany({
    where: { customerId: { in: userIds }, status: "DELIVERED", items: { some: { productId } } },
    select: { customerId: true },
  });
  return new Set(orders.map((o) => o.customerId));
}

async function findProduct(slug: string) {
  const product = await prisma.product.findUnique({
    where: { slug },
    select: { id: true, seller: { select: { userId: true } } },
  });
  if (!product) throw new AppError(404, "Product not found.");
  return product;
}

// Recalculates the cached average rating (1 decimal) and review count
async function recalculateRating(tx: Prisma.TransactionClient, productId: string) {
  const stats = await tx.review.aggregate({ where: { productId }, _avg: { rating: true }, _count: { _all: true } });
  await tx.product.update({
    where: { id: productId },
    data: { avgRating: Math.round((stats._avg.rating ?? 0) * 10) / 10, reviewCount: stats._count._all },
  });
}

// The new summary for the product page after a change
async function summary(productId: string) {
  const [product, groups] = await Promise.all([
    prisma.product.findUniqueOrThrow({ where: { id: productId }, select: { avgRating: true, reviewCount: true } }),
    prisma.review.groupBy({ by: ["rating"], where: { productId }, _count: { _all: true } }),
  ]);
  return {
    rating: product.avgRating,
    reviewCount: product.reviewCount,
    ratingBreakdown: [5, 4, 3, 2, 1].map((stars) => ({
      stars,
      count: groups.find((g) => g.rating === stars)?._count._all ?? 0,
    })),
  };
}

// GET /api/products/:slug/my-review -> may I review this, and my existing review
export async function getMyReview(userId: string, slug: string) {
  const product = await findProduct(slug);
  const [review, purchased] = await Promise.all([
    prisma.review.findUnique({
      where: { productId_userId: { productId: product.id, userId } },
      select: { id: true, rating: true, title: true, comment: true, createdAt: true },
    }),
    hasDeliveredPurchase(userId, product.id),
  ]);
  return { canReview: purchased && product.seller.userId !== userId, review };
}

// PUT /api/products/:slug/review -> create or update my review
export async function saveReview(userId: string, slug: string, input: ReviewInput) {
  const product = await findProduct(slug);
  if (product.seller.userId === userId) throw new AppError(403, "You can't review your own product.");
  if (!(await hasDeliveredPurchase(userId, product.id))) {
    throw new AppError(403, "You can review this product after an order with it has been delivered.");
  }

  await prisma.$transaction(async (tx) => {
    const data = { rating: input.rating, title: input.title ?? null, comment: input.comment };
    await tx.review.upsert({
      where: { productId_userId: { productId: product.id, userId } },
      create: { productId: product.id, userId, ...data },
      update: data,
    });
    await recalculateRating(tx, product.id);
  });
  clearCache(); // catalog pages show the rating
  return summary(product.id);
}

// DELETE /api/products/:slug/review -> delete my review
export async function deleteReview(userId: string, slug: string) {
  const product = await findProduct(slug);
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.review.deleteMany({ where: { productId: product.id, userId } });
    if (count === 0) throw new AppError(404, "You haven't reviewed this product.");
    await recalculateRating(tx, product.id);
  });
  clearCache();
  return summary(product.id);
}
