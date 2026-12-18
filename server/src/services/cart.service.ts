// Shopping cart, stored in the database (one cart per user).
// Quantities can never go above the stock the seller has.
import { prisma } from "../utils/prisma.js";
import { AppError } from "../utils/AppError.js";
import { cartTotals } from "../utils/pricing.js";
import { getCartCount } from "./catalog.service.js";

const MAX_PER_ITEM = 10; // one customer can't buy more than 10 of one item at once

// "Only 3 in stock" style message
function stockMessage(stock: number, inCart = 0) {
  if (stock === 0) return "Sorry, this item is out of stock.";
  return inCart ? `Only ${stock} in stock and you already have ${inCart} in your cart.` : `Only ${stock} in stock.`;
}

// ---------------------------------------------------------------------
// GET /api/cart
// ---------------------------------------------------------------------
export async function getCart(userId: string) {
  const items = await prisma.cartItem.findMany({
    where: { cart: { userId } },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      quantity: true,
      variant: {
        select: {
          id: true,
          name: true,
          sku: true,
          price: true,
          discountPrice: true,
          stock: true,
          product: {
            select: {
              id: true,
              title: true,
              slug: true,
              isActive: true,
              seller: { select: { storeName: true } },
              images: { orderBy: { position: "asc" }, take: 1, select: { url: true } },
            },
          },
        },
      },
    },
  });

  const lines = items.map((item) => {
    const v = item.variant;
    const price = Number(v.price);
    const salePrice = v.discountPrice != null ? Number(v.discountPrice) : null;
    const available = v.product.isActive && v.stock > 0;
    // Stock may have dropped since the item was added
    let problem: string | null = null;
    if (!v.product.isActive) problem = "This product is no longer sold.";
    else if (v.stock === 0) problem = "Out of stock. Remove it to continue.";
    else if (item.quantity > v.stock) problem = `Only ${v.stock} left. Please lower the quantity.`;

    return {
      id: item.id,
      quantity: item.quantity,
      maxQuantity: Math.min(v.stock, MAX_PER_ITEM),
      available,
      problem,
      variant: { id: v.id, name: v.name, sku: v.sku },
      product: {
        id: v.product.id,
        title: v.product.title,
        slug: v.product.slug,
        image: v.product.images[0]?.url ?? null,
        seller: v.product.seller.storeName,
      },
      price,
      salePrice,
      lineTotal: (salePrice ?? price) * item.quantity,
    };
  });

  // Only items that can actually be bought count towards the totals
  const summary = cartTotals(lines.filter((l) => l.available));
  return { items: lines, summary, canCheckout: lines.length > 0 && lines.every((l) => !l.problem) };
}

// ---------------------------------------------------------------------
// POST /api/cart/items { variantId, quantity }
// Adding the same variant again raises its quantity.
// ---------------------------------------------------------------------
export async function addToCart(userId: string, variantId: string, quantity: number) {
  const variant = await prisma.productVariant.findUnique({
    where: { id: variantId },
    select: { stock: true, product: { select: { isActive: true } } },
  });
  if (!variant || !variant.product.isActive) throw new AppError(404, "This product is no longer available.");

  // Every user has one cart; create it the first time
  const cart = await prisma.cart.upsert({ where: { userId }, update: {}, create: { userId }, select: { id: true } });

  const existing = await prisma.cartItem.findUnique({
    where: { cartId_variantId: { cartId: cart.id, variantId } },
    select: { quantity: true },
  });
  const inCart = existing?.quantity ?? 0;
  const newQuantity = inCart + quantity;
  if (newQuantity > variant.stock) throw new AppError(400, stockMessage(variant.stock, inCart));
  if (newQuantity > MAX_PER_ITEM) throw new AppError(400, `You can buy at most ${MAX_PER_ITEM} of one item.`);

  await prisma.cartItem.upsert({
    where: { cartId_variantId: { cartId: cart.id, variantId } },
    update: { quantity: newQuantity },
    create: { cartId: cart.id, variantId, quantity },
  });

  return { count: await getCartCount(userId) };
}

// The user's own cart item, or 404
async function findOwnItem(userId: string, itemId: string) {
  const item = await prisma.cartItem.findFirst({
    where: { id: itemId, cart: { userId } },
    select: { id: true, variant: { select: { stock: true } } },
  });
  if (!item) throw new AppError(404, "This item is not in your cart.");
  return item;
}

// PATCH /api/cart/items/:id { quantity }
export async function updateQuantity(userId: string, itemId: string, quantity: number) {
  const item = await findOwnItem(userId, itemId);
  if (quantity > item.variant.stock) throw new AppError(400, stockMessage(item.variant.stock));
  if (quantity > MAX_PER_ITEM) throw new AppError(400, `You can buy at most ${MAX_PER_ITEM} of one item.`);
  await prisma.cartItem.update({ where: { id: itemId }, data: { quantity } });
  return getCart(userId);
}

// DELETE /api/cart/items/:id
export async function removeItem(userId: string, itemId: string) {
  await findOwnItem(userId, itemId);
  await prisma.cartItem.delete({ where: { id: itemId } });
  return getCart(userId);
}
