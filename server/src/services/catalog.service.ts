// Small read-only catalog queries used by the navbar.
import { prisma } from "../utils/prisma.js";

// Top-level categories with their subcategories, for the categories menu
export function getCategoryTree() {
  return prisma.category.findMany({
    where: { parentId: null },
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      children: { orderBy: { sortOrder: "asc" }, select: { id: true, name: true, slug: true } },
    },
  });
}

// Number of items in the user's cart (sum of quantities), for the cart badge
export async function getCartCount(userId: string): Promise<number> {
  const result = await prisma.cartItem.aggregate({
    where: { cart: { userId } },
    _sum: { quantity: true },
  });
  return result._sum.quantity ?? 0;
}
