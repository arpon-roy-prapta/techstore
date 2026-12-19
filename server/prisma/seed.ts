// =====================================================================
// Demo data seed. Run it with:  npm run db:seed   (from the project root)
//
// It is SAFE TO RUN AGAIN: step 1 empties every table first, then
// everything is created fresh. Never run it against a production database.
//
// Demo accounts (password for all: Test@1234)
//   admin@test.com      admin
//   seller@test.com     seller "TechHub BD" (PC parts)
//   seller2@test.com    seller "Gadget Galaxy" (phones, accessories)
//   seller3@test.com    seller "Laptop Point" (laptops)
//   customer@test.com   customer with orders, reviews, a PC build and chats
//   customer2@test.com  customer with a PENDING seller application (admin can approve it)
//   customer3@test.com  extra customer (reviews, orders)
// =====================================================================
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.js";
import type { OrderStatus, PaymentMethod } from "../src/generated/prisma/enums.js";
import { brands, categories, sellers } from "./seed-data/catalog.js";
import { products } from "./seed-data/products.js";
// Real product photos (openly licensed, copied to Cloudinary). Credits: docs/IMAGE_CREDITS.md
import productImages from "./seed-data/productImages.json" with { type: "json" };
const photos: Record<string, string> = productImages;

if (process.env.NODE_ENV === "production") {
  throw new Error("Refusing to seed: NODE_ENV is production.");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const DEMO_PASSWORD = "Test@1234";
const SHIPPING_FEE = 100; // flat delivery charge in BDT

// ---------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------

// "ASUS TUF B650-PLUS" -> "asus-tuf-b650-plus"
function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

// A date `days` days ago (plus optional extra hours)
function daysAgo(days: number, plusHours = 0): Date {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000 + plusHours * 60 * 60 * 1000);
}

// Placeholder images from placehold.co (a reliable placeholder service).
// Each category gets its own colour so the shop doesn't look monotone.
const imageColors: Record<string, string> = {
  phones: "1e3a8a",
  laptops: "312e81",
  cpus: "7f1d1d",
  motherboards: "14532d",
  ram: "581c87",
  gpus: "064e3b",
  "power-supplies": "78350f",
  cases: "1f2937",
  storage: "0c4a6e",
  accessories: "831843",
};

function placeholderImage(text: string, rootCategory: string, size = 800): string {
  const bg = imageColors[rootCategory] ?? "334155";
  return `https://placehold.co/${size}x${size}/${bg}/ffffff/png?text=${encodeURIComponent(text)}`;
}

// ---------------------------------------------------------------------
// 1. Clear old data
// ---------------------------------------------------------------------
async function clearDatabase() {
  // TRUNCATE ... CASCADE empties all tables in one statement and ignores
  // foreign-key order. The Prisma migrations table is NOT touched.
  await prisma.$executeRawUnsafe(`
    TRUNCATE TABLE
      messages, conversations,
      pc_build_items, pc_builds,
      order_status_history, payments, order_items, orders,
      wishlists, cart_items, carts,
      reviews, product_images, product_variants, products,
      brands, categories,
      seller_profiles, addresses, users
    CASCADE;
  `);
}

async function main() {
  console.log("1/8 Clearing old data...");
  await clearDatabase();

  // -------------------------------------------------------------------
  // 2. Users: admin, 3 sellers, 3 customers
  // -------------------------------------------------------------------
  console.log("2/8 Creating users and sellers...");
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const admin = await prisma.user.create({
    data: { email: "admin@test.com", passwordHash, name: "Admin (Support)", role: "ADMIN", phone: "01700000000" },
  });

  // sellerKey -> SellerProfile id, plus the seller's user id (for chats)
  const sellerProfileIds: Record<string, string> = {};
  const sellerUserIds: Record<string, string> = {};
  for (const s of sellers) {
    const user = await prisma.user.create({
      data: {
        email: s.email,
        passwordHash,
        name: s.name,
        phone: s.phone,
        role: "SELLER",
        sellerProfile: {
          create: {
            storeName: s.storeName,
            slug: s.slug,
            description: s.description,
            phone: s.phone,
            address: s.address,
            logoUrl: placeholderImage(s.storeName, "cases", 200),
            status: "APPROVED",
            approvedAt: daysAgo(90),
          },
        },
      },
      include: { sellerProfile: true },
    });
    sellerProfileIds[s.key] = user.sellerProfile!.id;
    sellerUserIds[s.key] = user.id;
  }

  const customerData = [
    { email: "customer@test.com", name: "Avi Rahman", phone: "01811000001", city: "Dhaka", line1: "House 12, Road 5, Dhanmondi", postalCode: "1205" },
    { email: "customer2@test.com", name: "Farhana Akter", phone: "01811000002", city: "Chattogram", line1: "45 CDA Avenue, Nasirabad", postalCode: "4000" },
    { email: "customer3@test.com", name: "Sakib Chowdhury", phone: "01811000003", city: "Sylhet", line1: "22 Zindabazar Road", postalCode: "3100" },
  ];
  const customers = await Promise.all(
    customerData.map((c) =>
      prisma.user.create({
        data: {
          email: c.email,
          passwordHash,
          name: c.name,
          phone: c.phone,
          role: "CUSTOMER",
          addresses: {
            create: [
              { fullName: c.name, phone: c.phone, line1: c.line1, city: c.city, postalCode: c.postalCode, isDefault: true },
            ],
          },
          cart: { create: {} }, // every customer starts with an empty cart
        },
        include: { addresses: true },
      }),
    ),
  );
  const [customer, customer2, customer3] = customers;

  // A pending "Become a seller" application, so the admin approval flow can be tested
  await prisma.sellerProfile.create({
    data: {
      userId: customer2.id,
      storeName: "Farhana's Gadget Corner",
      slug: "farhanas-gadget-corner",
      description: "Phone cases, chargers and small gadgets.",
      phone: customer2.phone,
      address: "Shop 9, Afmi Plaza, Panchlaish, Chattogram 4203",
      status: "PENDING",
    },
  });

  // A second (office) address for the main demo customer
  await prisma.address.create({
    data: {
      userId: customer.id,
      fullName: customer.name,
      phone: customer.phone!,
      line1: "Level 7, 32 Kemal Ataturk Avenue",
      line2: "Banani",
      city: "Dhaka",
      postalCode: "1213",
    },
  });

  // -------------------------------------------------------------------
  // 3. Brands and categories
  // -------------------------------------------------------------------
  console.log("3/8 Creating brands and categories...");
  const brandIds: Record<string, string> = {};
  for (const name of brands) {
    const brand = await prisma.brand.create({
      data: { name, slug: slugify(name), logoUrl: placeholderImage(name, "cases", 200) },
    });
    brandIds[name] = brand.id;
  }

  // categoryIds: slug -> id; rootOf: slug -> top-level slug (for image colours)
  const categoryIds: Record<string, string> = {};
  const rootOf: Record<string, string> = {};
  let sortOrder = 0;
  for (const cat of categories) {
    const parent = await prisma.category.create({
      data: {
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        specFields: cat.specFields,
        imageUrl: placeholderImage(cat.name, cat.slug, 400),
        sortOrder: sortOrder++,
      },
    });
    categoryIds[cat.slug] = parent.id;
    rootOf[cat.slug] = cat.slug;

    for (const [i, child] of (cat.children ?? []).entries()) {
      const sub = await prisma.category.create({
        data: {
          name: child.name,
          slug: child.slug,
          description: child.description,
          parentId: parent.id,
          specFields: cat.specFields, // subcategories share the parent's filters
          imageUrl: placeholderImage(child.name, cat.slug, 400),
          sortOrder: i,
        },
      });
      categoryIds[child.slug] = sub.id;
      rootOf[child.slug] = cat.slug;
    }
  }

  // -------------------------------------------------------------------
  // 4. Products with variants and images
  // -------------------------------------------------------------------
  console.log(`4/8 Creating ${products.length} products...`);
  // title -> { productId, variant ids in order, variant data } for orders below
  const productByTitle: Record<string, { id: string; variants: { id: string; name: string; sku: string; price: number }[]; image: string }> = {};

  for (const [index, p] of products.entries()) {
    const brandId = brandIds[p.brand];
    const categoryId = categoryIds[p.category];
    if (!brandId || !categoryId) throw new Error(`Unknown brand/category on "${p.title}"`);

    const root = rootOf[p.category];
    const slug = slugify(p.title);
    // The cheapest price a buyer can pay (sale price if there is one)
    const minPrice = Math.min(...p.variants.map((v) => v.discountPrice ?? v.price));
    // The real photo if we have one, otherwise a coloured placeholder with the name
    const photo = photos[p.title];
    const mainImage = photo ?? placeholderImage(p.title, root);

    const created = await prisma.product.create({
      data: {
        title: p.title,
        slug,
        model: p.model,
        description: p.description,
        warrantyMonths: p.warrantyMonths,
        specs: p.specs,
        minPrice,
        sellerId: sellerProfileIds[p.seller],
        brandId,
        categoryId,
        // PC Builder fields (undefined for non-PC products = stored as NULL)
        pcSlot: p.pc?.pcSlot,
        socket: p.pc?.socket,
        ramType: p.pc?.ramType,
        formFactor: p.pc?.formFactor,
        tdpWatts: p.pc?.tdpWatts,
        gpuLengthMm: p.pc?.gpuLengthMm,
        psuWatts: p.pc?.psuWatts,
        caseMaxGpuMm: p.pc?.caseMaxGpuMm,
        supportedFormFactors: p.pc?.supportedFormFactors ?? [],
        variants: {
          create: p.variants.map((v, vi) => ({
            // e.g. TS-004-1 = product #4, variant #1
            sku: `TS-${String(index + 1).padStart(3, "0")}-${vi + 1}`,
            name: v.name,
            color: v.color,
            storage: v.storage,
            price: v.price,
            discountPrice: v.discountPrice,
            stock: v.stock,
            isDefault: vi === 0,
          })),
        },
        images: {
          create: photo
            ? [{ url: photo, altText: p.title, position: 0 }]
            : [
                { url: mainImage, altText: p.title, position: 0 },
                { url: placeholderImage(`${p.brand} ${p.model}`, root), altText: `${p.title} (alternate view)`, position: 1 },
              ],
        },
      },
      include: { variants: { orderBy: { sku: "asc" } } },
    });

    productByTitle[p.title] = {
      id: created.id,
      image: mainImage,
      variants: created.variants.map((v) => ({
        id: v.id,
        name: v.name,
        sku: v.sku,
        price: Number(v.discountPrice ?? v.price),
      })),
    };
  }

  // Look up a seeded product by its exact title (fails loudly on typos)
  function product(title: string) {
    const found = productByTitle[title];
    if (!found) throw new Error(`Seed product not found: "${title}"`);
    return found;
  }

  // Category tiles on the home page: show the photo of the first product in that
  // category (a product in a subcategory also counts for its top-level category)
  const tileDone = new Set<string>();
  for (const p of products) {
    const photo = photos[p.title];
    if (!photo) continue;
    for (const slug of new Set([p.category, rootOf[p.category]])) {
      if (tileDone.has(slug)) continue;
      tileDone.add(slug);
      await prisma.category.update({ where: { id: categoryIds[slug] }, data: { imageUrl: photo } });
    }
  }

  // -------------------------------------------------------------------
  // 5. Orders (one order per seller; orders from one checkout share checkoutId)
  // -------------------------------------------------------------------
  console.log("5/8 Creating sample orders...");
  const statusFlow: OrderStatus[] = ["PENDING", "CONFIRMED", "PACKED", "SHIPPED", "DELIVERED"];
  let orderCounter = 1;

  type OrderLine = { title: string; variant?: number; qty: number };
  async function createOrder(opts: {
    customer: (typeof customers)[number];
    checkoutId: string;
    seller: string;
    lines: OrderLine[];
    status: OrderStatus;
    method: PaymentMethod;
    daysAgo: number;
  }) {
    const createdAt = daysAgo(opts.daysAgo);
    const address = opts.customer.addresses[0];

    const items = opts.lines.map((line) => {
      const p = product(line.title);
      const v = p.variants[line.variant ?? 0];
      return {
        variantId: v.id,
        productId: p.id,
        title: line.title,
        variantName: v.name,
        sku: v.sku,
        imageUrl: p.image,
        unitPrice: v.price,
        quantity: line.qty,
        lineTotal: v.price * line.qty,
      };
    });
    const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
    const total = subtotal + SHIPPING_FEE;

    // Status timeline: every step up to the current one, a few hours apart.
    // A cancelled order goes PENDING -> CANCELLED.
    const steps: OrderStatus[] =
      opts.status === "CANCELLED" ? ["PENDING", "CANCELLED"] : statusFlow.slice(0, statusFlow.indexOf(opts.status) + 1);

    // Payment state that matches the order state
    let paymentStatus: "PENDING" | "PAID" | "REFUNDED" = "PENDING";
    if (opts.method === "MOCK_CARD") paymentStatus = opts.status === "CANCELLED" ? "REFUNDED" : "PAID";
    if (opts.method === "CASH_ON_DELIVERY" && opts.status === "DELIVERED") paymentStatus = "PAID";

    const datePart = createdAt.toISOString().slice(0, 10).replace(/-/g, "");
    const orderNumber = `TS-${datePart}-${String(orderCounter++).padStart(4, "0")}`;

    return prisma.order.create({
      data: {
        orderNumber,
        checkoutId: opts.checkoutId,
        customerId: opts.customer.id,
        sellerId: sellerProfileIds[opts.seller],
        status: opts.status,
        subtotal,
        shippingFee: SHIPPING_FEE,
        total,
        shipFullName: address.fullName,
        shipPhone: address.phone,
        shipLine1: address.line1,
        shipLine2: address.line2,
        shipCity: address.city,
        shipState: address.state,
        shipPostalCode: address.postalCode,
        shipCountry: address.country,
        createdAt,
        items: { create: items },
        payment: {
          create: {
            method: opts.method,
            status: paymentStatus,
            amount: total,
            transactionId: opts.method === "MOCK_CARD" ? `MOCK-${orderNumber}` : null,
            paidAt: paymentStatus === "PAID" ? createdAt : null,
          },
        },
        statusHistory: {
          create: steps.map((status, i) => ({
            status,
            createdAt: daysAgo(opts.daysAgo, i * 20),
            note: status === "CANCELLED" ? "Cancelled by customer" : undefined,
          })),
        },
      },
    });
  }

  // customer@test.com: a delivered PC upgrade
  await createOrder({
    customer, checkoutId: "CHK-DEMO-001", seller: "techhub", status: "DELIVERED", method: "MOCK_CARD", daysAgo: 30,
    lines: [
      { title: "AMD Ryzen 7 7800X3D Processor", qty: 1 },
      { title: "ASUS TUF GAMING B650-PLUS WIFI Motherboard", qty: 1 },
      { title: "Corsair Vengeance DDR5 6000MHz Desktop RAM", qty: 1 },
    ],
  });
  // customer@test.com: ONE checkout with TWO sellers -> two orders, same checkoutId
  const splitOrder = await createOrder({
    customer, checkoutId: "CHK-DEMO-002", seller: "techhub", status: "SHIPPED", method: "MOCK_CARD", daysAgo: 6,
    lines: [{ title: "Samsung 990 PRO PCIe 4.0 NVMe M.2 SSD", qty: 1 }],
  });
  await createOrder({
    customer, checkoutId: "CHK-DEMO-002", seller: "gadget", status: "DELIVERED", method: "MOCK_CARD", daysAgo: 6,
    lines: [{ title: "Logitech G502 HERO Gaming Mouse", qty: 1 }],
  });
  // customer@test.com: cash on delivery orders still in progress
  await createOrder({
    customer, checkoutId: "CHK-DEMO-003", seller: "gadget", status: "CONFIRMED", method: "CASH_ON_DELIVERY", daysAgo: 2,
    lines: [{ title: "Samsung Galaxy A56 5G", variant: 1, qty: 1 }, { title: "Samsung 25W USB-C Fast Charger", qty: 1 }],
  });
  await createOrder({
    customer, checkoutId: "CHK-DEMO-004", seller: "laptop", status: "PENDING", method: "CASH_ON_DELIVERY", daysAgo: 0,
    lines: [{ title: "Dell Inspiron 15 3530 Laptop", qty: 1 }],
  });
  // customer@test.com: a cancelled (refunded) order
  await createOrder({
    customer, checkoutId: "CHK-DEMO-005", seller: "gadget", status: "CANCELLED", method: "MOCK_CARD", daysAgo: 20,
    lines: [{ title: "Apple AirPods Pro 2 (USB-C)", qty: 1 }],
  });
  // Other customers
  await createOrder({
    customer: customer2, checkoutId: "CHK-DEMO-006", seller: "gadget", status: "DELIVERED", method: "CASH_ON_DELIVERY", daysAgo: 25,
    lines: [{ title: "Apple iPhone 16", qty: 1 }],
  });
  await createOrder({
    customer: customer3, checkoutId: "CHK-DEMO-007", seller: "laptop", status: "DELIVERED", method: "MOCK_CARD", daysAgo: 40,
    lines: [{ title: "HP Victus 15 Gaming Laptop", variant: 1, qty: 1 }],
  });
  await createOrder({
    customer: customer3, checkoutId: "CHK-DEMO-008", seller: "techhub", status: "PACKED", method: "CASH_ON_DELIVERY", daysAgo: 1,
    lines: [{ title: "Kingston NV3 PCIe 4.0 NVMe M.2 SSD", variant: 1, qty: 2 }],
  });

  // -------------------------------------------------------------------
  // 6. Reviews, then update each product's cached rating
  // -------------------------------------------------------------------
  // (customer@test.com received the Corsair RAM but has not reviewed it yet,
  // so the demo can show writing a review)
  console.log("6/8 Creating reviews...");
  const reviews: { user: (typeof customers)[number]; title: string; rating: number; heading: string; comment: string }[] = [
    { user: customer, title: "AMD Ryzen 7 7800X3D Processor", rating: 5, heading: "Gaming beast", comment: "Huge FPS jump over my old CPU and it runs cool." },
    { user: customer, title: "ASUS TUF GAMING B650-PLUS WIFI Motherboard", rating: 4, heading: "Solid board", comment: "Easy BIOS update and stable. First boot took a while for memory training." },
    { user: customer, title: "Logitech G502 HERO Gaming Mouse", rating: 5, heading: "Comfortable", comment: "Great grip and lots of buttons." },
    { user: customer2, title: "Apple iPhone 16", rating: 5, heading: "Love it", comment: "Battery lasts all day and the camera is excellent." },
    { user: customer2, title: "AMD Ryzen 7 7800X3D Processor", rating: 4, heading: "Fast but pricey", comment: "Amazing in games, a bit expensive." },
    { user: customer2, title: "Samsung Galaxy A56 5G", rating: 4, heading: "Good mid-ranger", comment: "Nice display, camera is fine in daylight." },
    { user: customer2, title: "ASUS Dual GeForce RTX 4060 OC 8GB Graphics Card", rating: 4, heading: "Quiet card", comment: "Runs 1080p games well and stays quiet." },
    { user: customer3, title: "HP Victus 15 Gaming Laptop", rating: 4, heading: "Value gaming laptop", comment: "Good for esports titles. Screen could be brighter." },
    { user: customer3, title: "Kingston NV3 PCIe 4.0 NVMe M.2 SSD", rating: 5, heading: "Cheap and fast", comment: "Windows boots in seconds." },
    { user: customer3, title: "Apple iPhone 16", rating: 3, heading: "Good, not great", comment: "Nice phone but charging is slow for the price." },
    { user: customer3, title: "Logitech G502 HERO Gaming Mouse", rating: 4, heading: "Heavy but precise", comment: "A bit heavy for me, sensor is perfect." },
    { user: customer3, title: "Xiaomi Redmi Note 14 Pro 5G", rating: 4, heading: "Great screen", comment: "Beautiful display and the battery easily lasts a day." },
  ];
  for (const [i, r] of reviews.entries()) {
    await prisma.review.create({
      data: {
        productId: product(r.title).id,
        userId: r.user.id,
        rating: r.rating,
        title: r.heading,
        comment: r.comment,
        createdAt: daysAgo(15 - i),
      },
    });
  }

  // Recalculate avgRating and reviewCount on the reviewed products
  const ratingStats = await prisma.review.groupBy({
    by: ["productId"],
    _avg: { rating: true },
    _count: { rating: true },
  });
  for (const stat of ratingStats) {
    await prisma.product.update({
      where: { id: stat.productId },
      data: {
        avgRating: Math.round((stat._avg.rating ?? 0) * 10) / 10,
        reviewCount: stat._count.rating,
      },
    });
  }

  // -------------------------------------------------------------------
  // 7. Wishlist, cart and a saved PC build for the main demo customer
  // -------------------------------------------------------------------
  console.log("7/8 Creating wishlist, cart and PC build...");
  for (const title of ["Apple iPhone 17 Pro", "Gigabyte GeForce RTX 4070 SUPER WINDFORCE OC 12G Graphics Card", "Apple MacBook Air 13-inch M4"]) {
    await prisma.wishlistItem.create({ data: { userId: customer.id, productId: product(title).id } });
  }

  const cart = await prisma.cart.findUniqueOrThrow({ where: { userId: customer.id } });
  await prisma.cartItem.create({
    data: { cartId: cart.id, variantId: product("Logitech MX Master 3S Wireless Mouse").variants[0].id, quantity: 1 },
  });

  // A fully compatible AM5 build:
  // PSU check: (120 W CPU + 220 W GPU + 100) x 1.3 = 572 W <= 750 W
  // GPU check: 261 mm <= 360 mm case clearance
  await prisma.pcBuild.create({
    data: {
      userId: customer.id,
      name: "AM5 1440p Gaming Build",
      items: {
        create: [
          { slot: "CPU", productId: product("AMD Ryzen 7 7800X3D Processor").id },
          { slot: "MOTHERBOARD", productId: product("ASUS TUF GAMING B650-PLUS WIFI Motherboard").id },
          { slot: "RAM", productId: product("Corsair Vengeance DDR5 6000MHz Desktop RAM").id },
          { slot: "GPU", productId: product("Gigabyte GeForce RTX 4070 SUPER WINDFORCE OC 12G Graphics Card").id },
          { slot: "STORAGE", productId: product("Samsung 990 PRO PCIe 4.0 NVMe M.2 SSD").id },
          { slot: "PSU", productId: product("Corsair RM750e 750W 80 PLUS Gold Power Supply").id },
          { slot: "CASE", productId: product("Corsair 4000D Airflow Mid-Tower Case").id },
        ],
      },
    },
  });

  // -------------------------------------------------------------------
  // 8. Two sample chats: one with a seller, one with admin support
  // -------------------------------------------------------------------
  console.log("8/8 Creating sample conversations...");
  const sellerUserId = sellerUserIds["techhub"];
  await prisma.conversation.create({
    data: {
      customerId: customer.id,
      supportUserId: sellerUserId,
      subject: "Will the RTX 4070 SUPER fit my case?",
      productId: product("Gigabyte GeForce RTX 4070 SUPER WINDFORCE OC 12G Graphics Card").id,
      lastMessageAt: daysAgo(1, 1),
      messages: {
        create: [
          { senderId: customer.id, body: "Hi! Will this card fit in a Corsair 4000D Airflow?", createdAt: daysAgo(1), readAt: daysAgo(1, 1) },
          { senderId: sellerUserId, body: "Yes. The card is 261 mm and the 4000D fits up to 360 mm, so you have plenty of room.", createdAt: daysAgo(1, 1) },
        ],
      },
    },
  });
  await prisma.conversation.create({
    data: {
      customerId: customer.id,
      supportUserId: admin.id,
      isSupport: true,
      subject: `Delivery time for order ${splitOrder.orderNumber}`,
      orderId: splitOrder.id,
      lastMessageAt: daysAgo(0, -2),
      messages: {
        create: [
          { senderId: customer.id, body: "When will my SSD arrive? The mouse came already.", createdAt: daysAgo(0, -3), readAt: daysAgo(0, -2) },
          { senderId: admin.id, body: "Your SSD has shipped from TechHub BD and should arrive within 2 days.", createdAt: daysAgo(0, -2) },
        ],
      },
    },
  });

  // Summary
  const counts = {
    users: await prisma.user.count(),
    categories: await prisma.category.count(),
    brands: await prisma.brand.count(),
    products: await prisma.product.count(),
    variants: await prisma.productVariant.count(),
    images: await prisma.productImage.count(),
    reviews: await prisma.review.count(),
    orders: await prisma.order.count(),
  };
  console.log("Seed finished:", counts);
  console.log(`Demo password for all accounts: ${DEMO_PASSWORD}`);
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
