// Small read-only catalog queries used by the navbar.
import { prisma } from "../utils/prisma.js";
import { cached } from "../utils/cache.js";

// Top-level categories with their subcategories, for the categories menu
export function getCategoryTree() {
  // Every page needs this for the navbar, so remember it for 60 seconds
  // (admin category changes call clearCache).
  return cached("category-tree", 60_000, () =>
    prisma.category.findMany({
      where: { parentId: null },
      orderBy: { sortOrder: "asc" },
      select: {
        id: true,
        name: true,
        slug: true,
        children: { orderBy: { sortOrder: "asc" }, select: { id: true, name: true, slug: true } },
      },
    }),
  );
}

// Number of items in the user's cart (sum of quantities), for the cart badge
export async function getCartCount(userId: string): Promise<number> {
  const result = await prisma.cartItem.aggregate({
    where: { cart: { userId } },
    _sum: { quantity: true },
  });
  return result._sum.quantity ?? 0;
}
