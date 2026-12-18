// Shopping cart. (Viewing and editing the cart page comes with the cart feature;
// for now the product page can add items.)
import { prisma } from "../utils/prisma.js";
import { AppError } from "../utils/AppError.js";
import { getCartCount } from "./catalog.service.js";

// Adds a product variant to the user's cart. Adding the same variant again
// raises its quantity, but never above the stock the seller has.
export async function addToCart(userId: string, variantId: string, quantity: number) {
  const variant = await prisma.productVariant.findUnique({
    where: { id: variantId },
    select: { stock: true, product: { select: { isActive: true } } },
  });
  if (!variant || !variant.product.isActive) throw new AppError(404, "This product is no longer available.");
  if (variant.stock === 0) throw new AppError(400, "Sorry, this item is out of stock.");

  // Every user has one cart; create it the first time
  const cart = await prisma.cart.upsert({ where: { userId }, update: {}, create: { userId }, select: { id: true } });

  const existing = await prisma.cartItem.findUnique({
    where: { cartId_variantId: { cartId: cart.id, variantId } },
    select: { quantity: true },
  });
  const newQuantity = (existing?.quantity ?? 0) + quantity;
  if (newQuantity > variant.stock) {
    const inCart = existing?.quantity ?? 0;
    throw new AppError(
      400,
      inCart
        ? `Only ${variant.stock} in stock and you already have ${inCart} in your cart.`
        : `Only ${variant.stock} in stock.`,
    );
  }

  await prisma.cartItem.upsert({
    where: { cartId_variantId: { cartId: cart.id, variantId } },
    update: { quantity: newQuantity },
    create: { cartId: cart.id, variantId, quantity },
  });

  return { count: await getCartCount(userId) };
}
