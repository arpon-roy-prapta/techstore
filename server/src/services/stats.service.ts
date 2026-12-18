// Numbers for the seller dashboard and the admin overview.
//
// "Sales" = the value of the products sold (order subtotals), not counting
// delivery fees and not counting cancelled orders.
import type { Prisma } from "../generated/prisma/client.js";
import { prisma } from "../utils/prisma.js";

const CHART_DAYS = 30;
const TIME_ZONE = "Asia/Dhaka"; // a "day" is a day in Bangladesh

// "2026-12-19" for a date, as the calendar day in Dhaka
const dayKey = (date: Date) => date.toLocaleDateString("en-CA", { timeZone: TIME_ZONE });

// Sales and order count per day for the last 30 days (today included).
// Days without orders are included with 0, so the chart has no gaps.
async function dailySales(where: Prisma.OrderWhereInput) {
  const since = new Date(Date.now() - CHART_DAYS * 24 * 60 * 60 * 1000);
  const orders = await prisma.order.findMany({
    where: { ...where, status: { not: "CANCELLED" }, createdAt: { gte: since } },
    select: { createdAt: true, subtotal: true },
  });

  const days = new Map<string, { date: string; sales: number; orders: number }>();
  for (let i = CHART_DAYS - 1; i >= 0; i--) {
    const date = dayKey(new Date(Date.now() - i * 24 * 60 * 60 * 1000));
    days.set(date, { date, sales: 0, orders: 0 });
  }
  for (const o of orders) {
    const day = days.get(dayKey(o.createdAt));
    if (day) {
      day.sales += Number(o.subtotal);
      day.orders += 1;
    }
  }
  return [...days.values()];
}

// The 5 products sold most (by quantity)
async function bestSellers(orderWhere: Prisma.OrderWhereInput) {
  const groups = await prisma.orderItem.groupBy({
    by: ["productId"],
    where: { productId: { not: null }, order: { ...orderWhere, status: { not: "CANCELLED" } } },
    _sum: { quantity: true, lineTotal: true },
    orderBy: { _sum: { quantity: "desc" } },
    take: 5,
  });
  const products = await prisma.product.findMany({
    where: { id: { in: groups.map((g) => g.productId!) } },
    select: { id: true, title: true, slug: true, images: { orderBy: { position: "asc" }, take: 1, select: { url: true } } },
  });
  return groups.map((g) => {
    const p = products.find((x) => x.id === g.productId);
    return {
      productId: g.productId!,
      title: p?.title ?? "Deleted product",
      slug: p?.slug ?? null,
      image: p?.images[0]?.url ?? null,
      quantity: g._sum.quantity ?? 0,
      sales: Number(g._sum.lineTotal ?? 0),
    };
  });
}

// GET /api/seller/stats
export async function sellerStats(sellerId: string) {
  const mine = { sellerId };
  const [sales, orders, pending, toShip, best, chart] = await Promise.all([
    prisma.order.aggregate({ where: { ...mine, status: { not: "CANCELLED" } }, _sum: { subtotal: true } }),
    prisma.order.count({ where: { ...mine, status: { not: "CANCELLED" } } }),
    prisma.order.count({ where: { ...mine, status: "PENDING" } }),
    prisma.order.count({ where: { ...mine, status: { in: ["CONFIRMED", "PACKED"] } } }),
    bestSellers(mine),
    dailySales(mine),
  ]);
  return {
    totals: { sales: Number(sales._sum.subtotal ?? 0), orders, pending, toShip },
    bestSellers: best,
    chart,
  };
}

// GET /api/admin/stats
export async function adminStats() {
  const [sales, orders, ordersByStatus, usersByRole, blocked, pendingSellers, products, best, chart] =
    await Promise.all([
      prisma.order.aggregate({ where: { status: { not: "CANCELLED" } }, _sum: { subtotal: true } }),
      prisma.order.count({ where: { status: { not: "CANCELLED" } } }),
      prisma.order.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.user.groupBy({ by: ["role"], _count: { _all: true } }),
      prisma.user.count({ where: { isActive: false } }),
      prisma.sellerProfile.count({ where: { status: "PENDING" } }),
      prisma.product.count({ where: { isActive: true } }),
      bestSellers({}),
      dailySales({}),
    ]);

  const byRole = (role: string) => usersByRole.find((u) => u.role === role)?._count._all ?? 0;
  return {
    totals: {
      sales: Number(sales._sum.subtotal ?? 0),
      orders,
      customers: byRole("CUSTOMER"),
      sellers: byRole("SELLER"),
      blockedUsers: blocked,
      pendingSellers,
      products,
    },
    ordersByStatus: Object.fromEntries(ordersByStatus.map((s) => [s.status, s._count._all])),
    bestSellers: best,
    chart,
  };
}
