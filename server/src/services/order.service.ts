// Orders after checkout: listing, details, status changes and cancelling.
//
// The same functions serve three kinds of users. A "scope" says whose
// orders the caller may see:
//   customer -> only orders they placed
//   seller   -> only orders for their own shop
//   admin    -> every order
// Asking for an order outside your scope gives 404, so ids of other
// people's orders are not revealed.
import { prisma } from "../utils/prisma.js";
import { AppError } from "../utils/AppError.js";
import { clearCache } from "../utils/cache.js";
import { CANCELLABLE, canMove, nextStatuses } from "../utils/orderStatus.js";
import type { OrderStatus, Prisma } from "../generated/prisma/client.js";

export type Scope = { kind: "customer"; userId: string } | { kind: "seller"; sellerId: string } | { kind: "admin" };

const PAGE_SIZE = 10;

function scopeWhere(scope: Scope): Prisma.OrderWhereInput {
  if (scope.kind === "customer") return { customerId: scope.userId };
  if (scope.kind === "seller") return { sellerId: scope.sellerId };
  return {};
}

// ---------------------------------------------------------------------
// Lists
// ---------------------------------------------------------------------
type ListQuery = { status: OrderStatus | "ALL"; q?: string; page: number };

export async function listOrders(scope: Scope, { status, q, page }: ListQuery) {
  const where: Prisma.OrderWhereInput = { ...scopeWhere(scope) };
  if (status !== "ALL") where.status = status;
  if (q) {
    where.OR = [
      { orderNumber: { contains: q, mode: "insensitive" } },
      { items: { some: { title: { contains: q, mode: "insensitive" } } } },
      { customer: { name: { contains: q, mode: "insensitive" } } },
      { shipFullName: { contains: q, mode: "insensitive" } },
    ];
  }

  const [total, orders, counts] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        orderNumber: true,
        status: true,
        total: true,
        createdAt: true,
        shipFullName: true,
        seller: { select: { storeName: true } },
        customer: { select: { name: true } },
        payment: { select: { method: true, status: true } },
        items: { select: { title: true, quantity: true, imageUrl: true }, take: 3 },
        _count: { select: { items: true } },
      },
    }),
    // How many orders in each status, for the filter tabs
    prisma.order.groupBy({ by: ["status"], where: scopeWhere(scope), _count: { _all: true } }),
  ]);

  return {
    orders: orders.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      status: o.status,
      total: Number(o.total),
      createdAt: o.createdAt,
      seller: o.seller.storeName,
      customer: o.customer.name,
      paymentMethod: o.payment?.method ?? null,
      paymentStatus: o.payment?.status ?? null,
      items: o.items,
      itemCount: o._count.items,
    })),
    statusCounts: Object.fromEntries(counts.map((c) => [c.status, c._count._all])),
    pagination: { page, pageSize: PAGE_SIZE, total, totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)) },
  };
}

// ---------------------------------------------------------------------
// One order
// ---------------------------------------------------------------------
export async function getOrder(scope: Scope, orderId: string) {
  const o = await prisma.order.findFirst({
    where: { id: orderId, ...scopeWhere(scope) },
    include: {
      seller: { select: { storeName: true, phone: true } },
      customer: { select: { name: true, email: true, phone: true } },
      payment: { select: { method: true, status: true, transactionId: true, amount: true, paidAt: true } },
      items: {
        select: {
          id: true,
          title: true,
          variantName: true,
          sku: true,
          imageUrl: true,
          unitPrice: true,
          quantity: true,
          lineTotal: true,
          variant: { select: { product: { select: { slug: true } } } },
        },
      },
      statusHistory: {
        orderBy: { createdAt: "asc" },
        select: { id: true, status: true, note: true, createdAt: true, changedById: true, changedBy: { select: { role: true } } },
      },
    },
  });
  if (!o) throw new AppError(404, "Order not found.");

  return {
    id: o.id,
    orderNumber: o.orderNumber,
    checkoutId: o.checkoutId,
    status: o.status,
    createdAt: o.createdAt,
    subtotal: Number(o.subtotal),
    shippingFee: Number(o.shippingFee),
    total: Number(o.total),
    seller: o.seller,
    // The seller sees the customer's contact details only through the address
    customer: scope.kind === "admin" ? o.customer : { name: o.customer.name },
    address: {
      fullName: o.shipFullName,
      phone: o.shipPhone,
      line1: o.shipLine1,
      line2: o.shipLine2,
      city: o.shipCity,
      state: o.shipState,
      postalCode: o.shipPostalCode,
      country: o.shipCountry,
    },
    payment: o.payment && { ...o.payment, amount: Number(o.payment.amount) },
    items: o.items.map(({ variant, ...i }) => ({
      ...i,
      unitPrice: Number(i.unitPrice),
      lineTotal: Number(i.lineTotal),
      productSlug: variant?.product.slug ?? null, // null if the product was deleted
    })),
    history: o.statusHistory.map((h) => ({
      id: h.id,
      status: h.status,
      note: h.note,
      createdAt: h.createdAt,
      by: !h.changedBy
        ? null // placed by the system at checkout
        : h.changedById === o.customerId
          ? "Customer"
          : h.changedBy.role === "ADMIN"
            ? "TechStore support"
            : "Seller",
    })),
    // What the caller may do next (the page shows only these buttons)
    nextStatuses: scope.kind === "customer" ? [] : nextStatuses(o.status),
    canCancel: CANCELLABLE.includes(o.status),
  };
}

// ---------------------------------------------------------------------
// Change the status. Every change is written to order_status_history.
// ---------------------------------------------------------------------
export async function changeStatus(scope: Scope, orderId: string, to: OrderStatus, note: string | undefined, changedById: string) {
  const order = await prisma.order.findFirst({
    where: { id: orderId, ...scopeWhere(scope) },
    select: { id: true, status: true, payment: { select: { method: true, status: true } } },
  });
  if (!order) throw new AppError(404, "Order not found.");

  // Customers may only cancel
  if (scope.kind === "customer" && to !== "CANCELLED") throw new AppError(403, "You can only cancel an order.");
  if (!canMove(order.status, to)) {
    const message =
      to === "CANCELLED"
        ? "This order has already been shipped, so it can't be cancelled."
        : `An order that is ${order.status.toLowerCase()} can't be marked as ${to.toLowerCase()}.`;
    throw new AppError(409, message);
  }

  await prisma.$transaction(async (tx) => {
    // Check the status again inside the transaction, so two people changing
    // the same order at once can't both succeed
    const updated = await tx.order.updateMany({ where: { id: order.id, status: order.status }, data: { status: to } });
    if (updated.count === 0) throw new AppError(409, "This order was just changed by someone else. Please reload.");

    await tx.orderStatusHistory.create({ data: { orderId: order.id, status: to, note, changedById } });

    if (to === "CANCELLED") {
      // Put the items back in stock
      const items = await tx.orderItem.findMany({ where: { orderId: order.id }, select: { variantId: true, quantity: true } });
      for (const item of items) {
        if (!item.variantId) continue; // the product was deleted since
        await tx.productVariant.update({ where: { id: item.variantId }, data: { stock: { increment: item.quantity } } });
      }
      // Online payments are refunded (simulated); unpaid cash on delivery is never collected
      if (order.payment) {
        await tx.payment.update({
          where: { orderId: order.id },
          data: { status: order.payment.status === "PAID" ? "REFUNDED" : "FAILED" },
        });
      }
    }

    // Cash on delivery is paid when the parcel is delivered
    if (to === "DELIVERED" && order.payment?.method === "CASH_ON_DELIVERY" && order.payment.status === "PENDING") {
      await tx.payment.update({ where: { orderId: order.id }, data: { status: "PAID", paidAt: new Date() } });
    }
  });

  if (to === "CANCELLED") clearCache(); // stock changed
  return getOrder(scope, order.id);
}
