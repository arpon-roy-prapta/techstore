// API tests: the main shopping flows against the real Express app and database.
//
// The test creates its own category, brand, seller and product, and deletes
// everything at the end, so the demo data is never touched.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import bcrypt from "bcryptjs";
import { prisma } from "../utils/prisma.js";
import { clearCache } from "../utils/cache.js";
import { GOOD_ADDRESS, PASSWORD, Session, TEST_PREFIX, startApp, stopApp, uniqueEmail } from "./helpers.js";

const run = Date.now();
const customer = new Session();
const otherCustomer = new Session();
const seller = new Session();
const admin = new Session();
const guest = new Session();

const customerEmail = uniqueEmail("customer");
const otherEmail = uniqueEmail("other");
const sellerEmail = uniqueEmail("seller");
const adminEmail = uniqueEmail("admin");

let variantId = "";
let addressId = "";
const STOCK = 10;
const PRICE = 2000; // below 5000, so delivery costs 100

const stockNow = async () => (await prisma.productVariant.findUniqueOrThrow({ where: { id: variantId } })).stock;

// Puts one unit in the cart and pays by cash on delivery; returns the new order id
async function placeOrder(session: Session, quantity = 1) {
  await session.post("/cart/items", { variantId, quantity });
  const pay = await session.post("/checkout/pay", { addressId, method: "CASH_ON_DELIVERY" });
  expect(pay.status).toBe(201);
  const orders = await session.get("/orders");
  return { checkoutId: pay.data.checkoutId as string, orderId: orders.data.orders[0].id as string };
}

beforeAll(async () => {
  await startApp();

  // --- seller, admin, category, brand and a product with 10 in stock (made directly in the database)
  const hash = await bcrypt.hash(PASSWORD, 4);
  const sellerUser = await prisma.user.create({
    data: { name: "Test Seller", email: sellerEmail, passwordHash: hash, role: "SELLER" },
  });
  await prisma.user.create({ data: { name: "Test Admin", email: adminEmail, passwordHash: hash, role: "ADMIN" } });
  const profile = await prisma.sellerProfile.create({
    data: { userId: sellerUser.id, storeName: "Test Store", slug: `${TEST_PREFIX}store-${run}`, status: "APPROVED" },
  });
  const category = await prisma.category.create({ data: { name: `${TEST_PREFIX}cat-${run}`, slug: `${TEST_PREFIX}cat-${run}` } });
  const brand = await prisma.brand.create({ data: { name: `${TEST_PREFIX}brand-${run}`, slug: `${TEST_PREFIX}brand-${run}` } });
  const product = await prisma.product.create({
    data: {
      sellerId: profile.id,
      categoryId: category.id,
      brandId: brand.id,
      title: `${TEST_PREFIX}gadget-${run}`,
      slug: `${TEST_PREFIX}gadget-${run}`,
      model: "ZZ-1",
      description: "Product used by the automated tests",
      minPrice: PRICE,
      variants: { create: { sku: `${TEST_PREFIX}sku-${run}`, name: "Default", price: PRICE, stock: STOCK } },
    },
    include: { variants: true },
  });
  variantId = product.variants[0].id;
  clearCache();
});

afterAll(async () => {
  // Delete everything the tests created, children before parents
  const users = await prisma.user.findMany({ where: { email: { startsWith: TEST_PREFIX } }, select: { id: true } });
  const userIds = users.map((u) => u.id);
  const orders = await prisma.order.findMany({ where: { customerId: { in: userIds } }, select: { id: true } });
  const orderIds = orders.map((o) => o.id);
  await prisma.payment.deleteMany({ where: { orderId: { in: orderIds } } });
  await prisma.orderStatusHistory.deleteMany({ where: { orderId: { in: orderIds } } });
  await prisma.orderItem.deleteMany({ where: { orderId: { in: orderIds } } });
  await prisma.order.deleteMany({ where: { id: { in: orderIds } } });
  await prisma.cartItem.deleteMany({ where: { cart: { userId: { in: userIds } } } });
  await prisma.cart.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.address.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.productVariant.deleteMany({ where: { sku: { startsWith: TEST_PREFIX } } });
  await prisma.product.deleteMany({ where: { slug: { startsWith: TEST_PREFIX } } });
  await prisma.category.deleteMany({ where: { slug: { startsWith: TEST_PREFIX } } });
  await prisma.brand.deleteMany({ where: { slug: { startsWith: TEST_PREFIX } } });
  await prisma.sellerProfile.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  clearCache();
  await stopApp();
});

describe("register and login", () => {
  it("registers a customer and logs them in", async () => {
    const res = await customer.post("/auth/register", { name: "Test Customer", email: customerEmail, password: PASSWORD, phone: "01712345678" });
    expect(res.status).toBe(201);
    expect(res.data.user.role).toBe("CUSTOMER");
    expect(res.data.user.passwordHash).toBeUndefined();
    const me = await customer.get("/auth/me");
    expect(me.data.user.email).toBe(customerEmail);
  });

  it("stores a bcrypt hash, never the password", async () => {
    const user = await prisma.user.findUniqueOrThrow({ where: { email: customerEmail } });
    expect(user.passwordHash).not.toContain(PASSWORD);
    expect(user.passwordHash.startsWith("$2")).toBe(true);
  });

  it("rejects a second account with the same e-mail", async () => {
    const res = await guest.post("/auth/register", { name: "Copy", email: customerEmail, password: PASSWORD });
    expect(res.status).toBe(409);
  });

  it("rejects a weak password and a bad e-mail", async () => {
    const res = await guest.post("/auth/register", { name: "X", email: "nope", password: "abc" });
    expect(res.status).toBe(400);
    expect(res.data.errors.email).toBeDefined();
    expect(res.data.errors.password).toBeDefined();
  });

  it("logs in with the right password", async () => {
    const other = new Session();
    const res = await other.post("/auth/login", { email: customerEmail, password: PASSWORD });
    expect(res.status).toBe(200);
    expect((await other.get("/auth/me")).data.user.email).toBe(customerEmail);
  });

  it("refuses a wrong password with a generic message", async () => {
    const res = await guest.post("/auth/login", { email: customerEmail, password: "Wrong@1234" });
    expect(res.status).toBe(401);
    expect(res.data.message).not.toContain(customerEmail);
  });

  it("logs out", async () => {
    const s = new Session();
    await s.post("/auth/login", { email: customerEmail, password: PASSWORD });
    await s.post("/auth/logout");
    expect((await s.get("/auth/me")).data.user).toBeNull();
  });

  it("refuses a blocked account", async () => {
    await otherCustomer.post("/auth/register", { name: "Other Customer", email: otherEmail, password: PASSWORD });
    await prisma.user.update({ where: { email: otherEmail }, data: { isActive: false } });
    expect((await otherCustomer.get("/cart")).status).toBe(401); // the existing session stops working
    const res = await new Session().post("/auth/login", { email: otherEmail, password: PASSWORD });
    expect(res.status).toBe(403);
    await prisma.user.update({ where: { email: otherEmail }, data: { isActive: true } });
    await otherCustomer.post("/auth/login", { email: otherEmail, password: PASSWORD });
  });
});

describe("role protection", () => {
  beforeAll(async () => {
    await seller.post("/auth/login", { email: sellerEmail, password: PASSWORD });
    await admin.post("/auth/login", { email: adminEmail, password: PASSWORD });
  });

  it("guests get 401 on protected routes", async () => {
    for (const path of ["/cart", "/orders", "/seller/products", "/admin/users", "/admin/stats"]) {
      expect((await guest.get(path)).status, path).toBe(401);
    }
  });

  it("a customer gets 403 on seller and admin routes", async () => {
    for (const path of ["/seller/products", "/seller/stats", "/admin/users", "/admin/orders"]) {
      expect((await customer.get(path)).status, path).toBe(403);
    }
  });

  it("a seller gets 403 on admin routes", async () => {
    for (const path of ["/admin/users", "/admin/stats", "/admin/sellers"]) {
      expect((await seller.get(path)).status, path).toBe(403);
    }
  });

  it("an admin can open the admin routes but not the cart", async () => {
    expect((await admin.get("/admin/stats")).status).toBe(200);
    expect((await admin.get("/cart")).status).toBe(403);
  });

  it("a seller sees only their own product list", async () => {
    const res = await seller.get("/seller/products");
    expect(res.status).toBe(200);
    expect(res.data.products.every((p: { title: string }) => p.title.startsWith(TEST_PREFIX))).toBe(true);
  });
});

describe("placing an order and stock", () => {
  beforeAll(async () => {
    const res = await customer.post("/users/me/addresses", GOOD_ADDRESS);
    expect(res.status).toBe(201);
    addressId = res.data.address.id;
  });

  it("never lets the cart go above the stock", async () => {
    const res = await customer.post("/cart/items", { variantId, quantity: 10 });
    expect(res.status).toBe(201);
    const more = await customer.post("/cart/items", { variantId, quantity: 5 });
    expect(more.status).toBe(400); // "only N left"
    // empty the cart again
    const cart = await customer.get("/cart");
    await customer.request("DELETE", `/cart/items/${cart.data.items[0].id}`);
  });

  it("calculates the cart total with delivery", async () => {
    await customer.post("/cart/items", { variantId, quantity: 2 });
    const cart = await customer.get("/cart");
    expect(cart.data.summary.subtotal).toBe(2 * PRICE);
    expect(cart.data.summary.delivery).toBe(100);
    expect(cart.data.summary.total).toBe(2 * PRICE + 100);
    await customer.request("DELETE", `/cart/items/${cart.data.items[0].id}`);
  });

  it("places an order (cash on delivery), reduces stock and empties the cart", async () => {
    const before = await stockNow();
    await customer.post("/cart/items", { variantId, quantity: 2 });
    const pay = await customer.post("/checkout/pay", { addressId, method: "CASH_ON_DELIVERY" });
    expect(pay.status).toBe(201);
    expect(await stockNow()).toBe(before - 2);

    const orders = await customer.get("/orders");
    const order = orders.data.orders[0];
    expect(order.status).toBe("PENDING");
    expect(Number(order.total)).toBe(2 * PRICE + 100);
    expect((await customer.get("/cart")).data.items).toHaveLength(0);
  });

  it("saves only method, transaction ID, amount and status for a payment (no card data)", async () => {
    const pay = await customer.post("/checkout/pay", { addressId, method: "MOCK_CARD", card: { name: "Test Buyer", number: "4242 4242 4242 4242", expiry: "12/39", cvv: "123" } }).catch(() => null);
    // No cart yet, so this is refused; now add an item and pay by card
    expect(pay?.status).toBe(400);
    await customer.post("/cart/items", { variantId, quantity: 1 });
    const ok = await customer.post("/checkout/pay", { addressId, method: "MOCK_CARD", card: { name: "Test Buyer", number: "4242 4242 4242 4242", expiry: "12/39", cvv: "123" } });
    expect(ok.status).toBe(201);
    const payment = await prisma.payment.findFirstOrThrow({ where: { order: { customer: { email: customerEmail } }, method: "MOCK_CARD" } });
    expect(payment.status).toBe("PAID");
    expect(payment.transactionId).toBeTruthy();
    expect(JSON.stringify(payment)).not.toContain("4242");
    expect(JSON.stringify(payment)).not.toContain("123");
  });

  it("another customer cannot see this customer's orders", async () => {
    const mine = (await customer.get("/orders")).data.orders[0].id;
    expect((await otherCustomer.get(`/orders/${mine}`)).status).toBe(404);
  });

  it("the seller sees the order", async () => {
    const res = await seller.get("/seller/orders");
    expect(res.data.orders.length).toBeGreaterThan(0);
  });
});

describe("failed payment", () => {
  it("a declined card creates no order, keeps the stock and keeps the cart", async () => {
    const stockBefore = await stockNow();
    const ordersBefore = (await customer.get("/orders")).data.orders.length;
    await customer.post("/cart/items", { variantId, quantity: 1 });

    const res = await customer.post("/checkout/pay", {
      addressId,
      method: "MOCK_CARD",
      card: { name: "Test Buyer", number: "4000 0000 0000 0002", expiry: "12/39", cvv: "123" },
    });
    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(res.status).toBeLessThan(500);
    expect(res.data.message).toBeTruthy();

    expect(await stockNow()).toBe(stockBefore);
    expect((await customer.get("/orders")).data.orders.length).toBe(ordersBefore);
    const cart = await customer.get("/cart");
    expect(cart.data.items).toHaveLength(1);
    await customer.request("DELETE", `/cart/items/${cart.data.items[0].id}`);
  });

  it("a wrong wallet OTP is refused", async () => {
    await customer.post("/cart/items", { variantId, quantity: 1 });
    const res = await customer.post("/checkout/pay", { addressId, method: "BKASH", wallet: { phone: "01712345678", otp: "000000" } });
    expect(res.status).toBeGreaterThanOrEqual(400);
    const cart = await customer.get("/cart");
    await customer.request("DELETE", `/cart/items/${cart.data.items[0].id}`);
  });

  it("a badly formatted card never reaches the gateway (400)", async () => {
    const res = await customer.post("/checkout/pay", { addressId, method: "MOCK_CARD", card: { name: "A", number: "123", expiry: "01/20", cvv: "1" } });
    expect(res.status).toBe(400);
    expect(res.data.errors).toBeDefined();
  });
});

describe("cancelling an order", () => {
  it("cancels a pending order and puts the stock back", async () => {
    const { orderId } = await placeOrder(customer, 3);
    const afterOrder = await stockNow();

    const res = await customer.post(`/orders/${orderId}/cancel`, { reason: "Changed my mind" });
    expect(res.status).toBe(200);
    expect(await stockNow()).toBe(afterOrder + 3);

    const order = (await customer.get(`/orders/${orderId}`)).data.order;
    expect(order.status).toBe("CANCELLED");
    expect(order.history.some((h: { status: string }) => h.status === "CANCELLED")).toBe(true);
  });

  it("cannot cancel the same order twice (stock is not added twice)", async () => {
    const { orderId } = await placeOrder(customer, 1);
    await customer.post(`/orders/${orderId}/cancel`);
    const stock = await stockNow();
    const again = await customer.post(`/orders/${orderId}/cancel`);
    expect(again.status).toBeGreaterThanOrEqual(400);
    expect(await stockNow()).toBe(stock);
  });

  it("cannot cancel once the order has shipped", async () => {
    const { orderId } = await placeOrder(customer, 1);
    for (const status of ["CONFIRMED", "PACKED", "SHIPPED"]) {
      const step = await seller.patch(`/seller/orders/${orderId}/status`, { status });
      expect(step.status, status).toBe(200);
    }
    const res = await customer.post(`/orders/${orderId}/cancel`);
    expect(res.status).toBeGreaterThanOrEqual(400);
    expect((await customer.get(`/orders/${orderId}`)).data.order.status).toBe("SHIPPED");
  });

  it("order status can only move one step forward", async () => {
    const { orderId } = await placeOrder(customer, 1);
    const skip = await seller.patch(`/seller/orders/${orderId}/status`, { status: "DELIVERED" });
    expect(skip.status).toBeGreaterThanOrEqual(400);
  });

  it("another customer cannot cancel it", async () => {
    const { orderId } = await placeOrder(customer, 1);
    expect((await otherCustomer.post(`/orders/${orderId}/cancel`)).status).toBe(404);
  });
});
