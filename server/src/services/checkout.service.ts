// Checkout: turns the cart into orders.
//
// Order of steps in pay():
//   1. Read the cart and check every item is still for sale and in stock
//   2. Charge the (simulated) payment. If it fails: stop. No order is
//      created, no stock changes, the cart stays as it was.
//   3. In ONE database transaction: create the orders, save the payments,
//      reduce stock and empty the cart. If anything fails, all of it is undone.
//
// One checkout can contain products from several sellers. Each seller gets
// their own order (they pack and ship separately); the orders share one
// checkoutId so the customer sees one confirmation and one invoice.
import crypto from "node:crypto";
import { prisma } from "../utils/prisma.js";
import { AppError } from "../utils/AppError.js";
import { cartTotals } from "../utils/pricing.js";
import { clearCache } from "../utils/cache.js";
import { chargeCard, chargeWallet, codReference } from "../utils/mockGateway.js";
import type { PayInput } from "../validators/checkout.schemas.js";
import type { PaymentMethod } from "../generated/prisma/client.js";

// Everything about the cart that checkout needs
async function loadCart(userId: string) {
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
          productId: true,
          product: {
            select: {
              title: true,
              isActive: true,
              sellerId: true,
              images: { orderBy: { position: "asc" }, take: 1, select: { url: true } },
            },
          },
        },
      },
    },
  });

  if (items.length === 0) throw new AppError(400, "Your cart is empty.");

  // Stop before charging anything if an item can't be bought
  for (const item of items) {
    const v = item.variant;
    if (!v.product.isActive) throw new AppError(409, `"${v.product.title}" is no longer sold. Remove it from your cart.`);
    if (item.quantity > v.stock) {
      throw new AppError(
        409,
        v.stock === 0
          ? `"${v.product.title}" just sold out. Remove it from your cart.`
          : `Only ${v.stock} of "${v.product.title}" left. Lower the quantity in your cart.`,
      );
    }
  }

  return items.map((item) => {
    const price = Number(item.variant.price);
    const salePrice = item.variant.discountPrice != null ? Number(item.variant.discountPrice) : null;
    return { ...item, price, salePrice, unitPrice: salePrice ?? price };
  });
}

// "TS-20261219-7K3QX9": date + random part (random, so two checkouts at the
// same moment can't get the same number)
function newOrderNumber(): string {
  // Today in Bangladesh time, as 20261219
  const date = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" }).replaceAll("-", "");
  const random = crypto.randomBytes(4).toString("hex").slice(0, 6).toUpperCase();
  return `TS-${date}-${random}`;
}

// ---------------------------------------------------------------------
// POST /api/checkout/pay
// ---------------------------------------------------------------------
export async function pay(userId: string, input: PayInput) {
  const address = await prisma.address.findFirst({ where: { id: input.addressId, userId } });
  if (!address) throw new AppError(400, "Choose one of your saved delivery addresses.");

  // 1. Check the cart
  const lines = await loadCart(userId);
  const totals = cartTotals(lines);

  // 2. Charge the simulated gateway (cash on delivery is paid later)
  let transactionId: string;
  if (input.method === "MOCK_CARD") {
    const result = await chargeCard(input.card.number);
    if (!result.ok) throw new AppError(402, result.reason); // 402 = Payment Required
    transactionId = result.transactionId;
  } else if (input.method === "BKASH" || input.method === "NAGAD") {
    const result = await chargeWallet(input.method, input.wallet.otp);
    if (!result.ok) throw new AppError(402, result.reason);
    transactionId = result.transactionId;
  } else {
    transactionId = codReference();
  }
  const paid = input.method !== "CASH_ON_DELIVERY";

  // Group the cart lines by seller: one order per seller
  const bySeller = new Map<string, typeof lines>();
  for (const line of lines) {
    const sellerId = line.variant.product.sellerId;
    bySeller.set(sellerId, [...(bySeller.get(sellerId) ?? []), line]);
  }

  const checkoutId = crypto.randomUUID();

  // 3. Everything below succeeds together or not at all
  await prisma.$transaction(
    async (tx) => {
      let index = 0;
      for (const [sellerId, sellerLines] of bySeller) {
        index++;
        // Reduce stock first. "stock >= quantity" in the WHERE makes this safe
        // even if two customers buy the last item at the same moment.
        for (const line of sellerLines) {
          const updated = await tx.productVariant.updateMany({
            where: { id: line.variant.id, stock: { gte: line.quantity } },
            data: { stock: { decrement: line.quantity } },
          });
          if (updated.count === 0) {
            throw new AppError(409, `"${line.variant.product.title}" just sold out. You were not charged.`);
          }
        }

        const subtotal = sellerLines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
        // The whole checkout pays one delivery charge, added to the first order
        const shippingFee = index === 1 ? totals.delivery : 0;
        const total = subtotal + shippingFee;

        await tx.order.create({
          data: {
            orderNumber: newOrderNumber(),
            checkoutId,
            customerId: userId,
            sellerId,
            status: "PENDING", // the seller confirms it next
            subtotal,
            shippingFee,
            total,
            shipFullName: address.fullName,
            shipPhone: address.phone,
            shipLine1: address.line1,
            shipLine2: address.line2,
            shipCity: address.city,
            shipState: address.state,
            shipPostalCode: address.postalCode,
            shipCountry: address.country,
            items: {
              create: sellerLines.map((l) => ({
                variantId: l.variant.id,
                productId: l.variant.productId,
                title: l.variant.product.title,
                variantName: l.variant.name,
                sku: l.variant.sku,
                imageUrl: l.variant.product.images[0]?.url ?? null,
                unitPrice: l.unitPrice,
                quantity: l.quantity,
                lineTotal: l.unitPrice * l.quantity,
              })),
            },
            // Only the method, transaction ID, amount and status are stored.
            // Card numbers, CVVs and OTPs are never saved.
            payment: {
              create: {
                method: input.method as PaymentMethod,
                status: paid ? "PAID" : "PENDING",
                transactionId: bySeller.size > 1 ? `${transactionId}-${index}` : transactionId,
                amount: total,
                paidAt: paid ? new Date() : null,
              },
            },
            statusHistory: {
              create: {
                status: "PENDING",
                note: paid ? "Order placed and paid online" : "Order placed, cash on delivery",
              },
            },
          },
        });
      }

      // Empty the cart
      await tx.cartItem.deleteMany({ where: { cart: { userId } } });
    },
    { timeout: 20000 },
  );

  clearCache(); // stock changed, so cached product lists are out of date
  return { checkoutId };
}

// ---------------------------------------------------------------------
// GET /api/checkout/:checkoutId -> the confirmation page data
// ---------------------------------------------------------------------
export async function getCheckout(userId: string, checkoutId: string) {
  const orders = await prisma.order.findMany({
    where: { checkoutId, customerId: userId }, // only the customer's own orders
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      orderNumber: true,
      status: true,
      subtotal: true,
      shippingFee: true,
      total: true,
      createdAt: true,
      shipFullName: true,
      shipPhone: true,
      shipLine1: true,
      shipLine2: true,
      shipCity: true,
      shipState: true,
      shipPostalCode: true,
      shipCountry: true,
      seller: { select: { storeName: true } },
      items: {
        select: { id: true, title: true, variantName: true, sku: true, imageUrl: true, unitPrice: true, quantity: true, lineTotal: true },
      },
      payment: { select: { method: true, status: true, transactionId: true, amount: true, paidAt: true } },
    },
  });
  if (orders.length === 0) throw new AppError(404, "Order not found.");

  const first = orders[0];
  return {
    checkoutId,
    placedAt: first.createdAt,
    method: first.payment?.method ?? "CASH_ON_DELIVERY",
    paymentStatus: first.payment?.status ?? "PENDING",
    address: {
      fullName: first.shipFullName,
      phone: first.shipPhone,
      line1: first.shipLine1,
      line2: first.shipLine2,
      city: first.shipCity,
      state: first.shipState,
      postalCode: first.shipPostalCode,
      country: first.shipCountry,
    },
    orders: orders.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      status: o.status,
      seller: o.seller.storeName,
      subtotal: Number(o.subtotal),
      shippingFee: Number(o.shippingFee),
      total: Number(o.total),
      transactionId: o.payment?.transactionId ?? null,
      items: o.items.map((i) => ({
        ...i,
        unitPrice: Number(i.unitPrice),
        lineTotal: Number(i.lineTotal),
      })),
    })),
    total: orders.reduce((sum, o) => sum + Number(o.total), 0),
    shippingFee: orders.reduce((sum, o) => sum + Number(o.shippingFee), 0),
  };
}

export type CheckoutSummary = Awaited<ReturnType<typeof getCheckout>>;
