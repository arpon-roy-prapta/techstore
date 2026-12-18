// Product management for sellers. Every function takes the seller's id and
// only ever reads or changes that seller's own products.
import type { Prisma } from "../generated/prisma/client.js";
import { z } from "zod";
import { prisma } from "../utils/prisma.js";
import { AppError } from "../utils/AppError.js";
import { clearCache } from "../utils/cache.js";
import { deleteImages } from "../utils/cloudinary.js";
import { PC_SLOT_BY_CATEGORY, SPEC_FORMS, pcFieldsFor, pcSchema, specsSchema } from "../config/productForms.js";
import type { ProductInput } from "../validators/sellerProduct.schemas.js";

// "Low stock" means fewer than 5 left (but not zero; zero is "out of stock")
export const LOW_STOCK = 5;

// The seller profile of the logged-in user. Only approved sellers may manage products.
export async function getSellerId(userId: string): Promise<string> {
  const profile = await prisma.sellerProfile.findUnique({ where: { userId }, select: { id: true, status: true } });
  if (!profile || profile.status !== "APPROVED") {
    throw new AppError(403, "Your seller account is not approved.");
  }
  return profile.id;
}

// A product of this seller, or 404. (404, not 403, so other sellers' product ids aren't revealed.)
async function findOwnProduct(sellerId: string, productId: string) {
  const product = await prisma.product.findFirst({
    where: { id: productId, sellerId },
    include: { variants: true, images: true, category: { include: { parent: true } } },
  });
  if (!product) throw new AppError(404, "Product not found.");
  return product;
}

// ---------------------------------------------------------------------
// Form options: categories (with their spec fields), brands
// ---------------------------------------------------------------------
export async function getFormOptions() {
  const [categories, brands] = await Promise.all([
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
    prisma.brand.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  // Flat list: "Laptops", "Laptops › Gaming Laptops", ... each with its form
  const options = categories.flatMap((top) => {
    const entry = (c: { id: string; name: string; slug: string }, label: string) => {
      const slot = PC_SLOT_BY_CATEGORY[c.slug] ?? null;
      return { id: c.id, label, rootSlug: top.slug, pcSlot: slot, specFields: SPEC_FORMS[top.slug] ?? [], pcFields: pcFieldsFor(slot) };
    };
    return [entry(top, top.name), ...top.children.map((child) => entry(child, `${top.name} › ${child.name}`))];
  });

  return { categories: options, brands, lowStock: LOW_STOCK };
}

// ---------------------------------------------------------------------
// Dashboard and lists
// ---------------------------------------------------------------------
export async function getDashboard(sellerId: string) {
  const [products, active, lowStock, outOfStock, lowStockCount] = await Promise.all([

    prisma.product.count({ where: { sellerId } }),
    prisma.product.count({ where: { sellerId, isActive: true } }),
    prisma.productVariant.findMany({
      where: { product: { sellerId }, stock: { lt: LOW_STOCK } },
      orderBy: [{ stock: "asc" }, { sku: "asc" }],
      take: 30, // the 30 most urgent; the count below covers all of them
      select: {
        id: true,
        sku: true,
        name: true,
        stock: true,
        product: { select: { id: true, title: true } },
      },
    }),
    prisma.productVariant.count({ where: { product: { sellerId }, stock: 0 } }),
    prisma.productVariant.count({ where: { product: { sellerId }, stock: { lt: LOW_STOCK } } }),
  ]);

  return {
    stats: { products, active, hidden: products - active, lowStock: lowStockCount - outOfStock, outOfStock },
    // Variants that need restocking (out of stock first)
    lowStockItems: lowStock,
  };
}

export async function listProducts(sellerId: string, query: { q?: string; filter: string; page: number }) {
  const where: Prisma.ProductWhereInput = { sellerId };
  if (query.q) {
    where.OR = [
      { title: { contains: query.q, mode: "insensitive" } },
      { model: { contains: query.q, mode: "insensitive" } },
      { variants: { some: { sku: { contains: query.q, mode: "insensitive" } } } },
    ];
  }
  if (query.filter === "low") where.variants = { some: { stock: { gt: 0, lt: LOW_STOCK } } };
  if (query.filter === "out") where.variants = { some: { stock: 0 } };
  if (query.filter === "hidden") where.isActive = false;

  const limit = 10;
  const [total, rows] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
      skip: (query.page - 1) * limit,
      take: limit,
      select: {
        id: true,
        title: true,
        slug: true,
        model: true,
        isActive: true,
        updatedAt: true,
        category: { select: { name: true } },
        brand: { select: { name: true } },
        images: { orderBy: { position: "asc" }, take: 1, select: { url: true } },
        variants: { select: { price: true, discountPrice: true, stock: true } },
      },
    }),
  ]);

  return {
    products: rows.map((p) => {
      const prices = p.variants.map((v) => Number(v.discountPrice ?? v.price));
      return {
        id: p.id,
        title: p.title,
        slug: p.slug,
        model: p.model,
        isActive: p.isActive,
        updatedAt: p.updatedAt,
        category: p.category.name,
        brand: p.brand.name,
        image: p.images[0]?.url ?? null,
        minPrice: Math.min(...prices),
        maxPrice: Math.max(...prices),
        variantCount: p.variants.length,
        totalStock: p.variants.reduce((sum, v) => sum + v.stock, 0),
        lowStockVariants: p.variants.filter((v) => v.stock > 0 && v.stock < LOW_STOCK).length,
        outOfStockVariants: p.variants.filter((v) => v.stock === 0).length,
      };
    }),
    pagination: { page: query.page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

// Every variant of every product, for the stock page
export async function listStock(sellerId: string, query: { q?: string; filter: string }) {
  const where: Prisma.ProductVariantWhereInput = { product: { sellerId } };
  if (query.q) {
    where.OR = [
      { sku: { contains: query.q, mode: "insensitive" } },
      { product: { title: { contains: query.q, mode: "insensitive" } } },
    ];
  }
  if (query.filter === "low") where.stock = { gt: 0, lt: LOW_STOCK };
  if (query.filter === "out") where.stock = 0;

  const variants = await prisma.productVariant.findMany({
    where,
    orderBy: [{ stock: "asc" }, { sku: "asc" }],
    take: 200,
    select: {
      id: true,
      sku: true,
      name: true,
      stock: true,
      price: true,
      discountPrice: true,
      product: { select: { id: true, title: true, images: { orderBy: { position: "asc" }, take: 1, select: { url: true } } } },
    },
  });
  return {
    variants: variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      name: v.name,
      stock: v.stock,
      price: Number(v.discountPrice ?? v.price),
      productId: v.product.id,
      productTitle: v.product.title,
      image: v.product.images[0]?.url ?? null,
    })),
  };
}

export async function updateStock(sellerId: string, variantId: string, stock: number) {
  const variant = await prisma.productVariant.findFirst({ where: { id: variantId, product: { sellerId } } });
  if (!variant) throw new AppError(404, "Variant not found.");
  const updated = await prisma.productVariant.update({ where: { id: variantId }, data: { stock }, select: { id: true, stock: true } });
  clearCache(); // stock badges in the shop
  return updated;
}

// ---------------------------------------------------------------------
// One product (for the edit form)
// ---------------------------------------------------------------------
export async function getProduct(sellerId: string, productId: string) {
  const p = await findOwnProduct(sellerId, productId);
  return {
    id: p.id,
    slug: p.slug,
    title: p.title,
    model: p.model,
    description: p.description,
    categoryId: p.categoryId,
    brandId: p.brandId,
    warrantyMonths: p.warrantyMonths,
    isActive: p.isActive,
    specs: p.specs,
    pc: {
      socket: p.socket,
      ramType: p.ramType,
      formFactor: p.formFactor,
      tdpWatts: p.tdpWatts,
      gpuLengthMm: p.gpuLengthMm,
      psuWatts: p.psuWatts,
      caseMaxGpuMm: p.caseMaxGpuMm,
      supportedFormFactors: p.supportedFormFactors,
    },
    variants: [...p.variants]
      .sort((a, b) => Number(b.isDefault) - Number(a.isDefault) || a.createdAt.getTime() - b.createdAt.getTime())
      .map((v) => ({
        id: v.id,
        color: v.color,
        storage: v.storage,
        sku: v.sku,
        price: Number(v.price),
        discountPrice: v.discountPrice != null ? Number(v.discountPrice) : null,
        stock: v.stock,
      })),
    images: [...p.images].sort((a, b) => a.position - b.position).map((i) => ({ url: i.url, publicId: i.publicId })),
  };
}

// ---------------------------------------------------------------------
// Create / update
// ---------------------------------------------------------------------

// Checks the category, brand, specs, PC fields and SKUs, and returns the
// product columns to save. Shared by create and update.
async function prepare(input: ProductInput, productId: string | null) {
  const [category, brand] = await Promise.all([
    prisma.category.findUnique({ where: { id: input.categoryId }, include: { parent: true } }),
    prisma.brand.findUnique({ where: { id: input.brandId }, select: { id: true } }),
  ]);
  if (!category) throw new AppError(400, "Choose a valid category.");
  if (!brand) throw new AppError(400, "Choose a valid brand.");

  // Specs and PC fields are checked against the chosen category's form.
  // Errors come back as "specs.ram_gb" / "pc.socket" so the form can show them next to the field.
  const rootSlug = category.parent?.slug ?? category.slug;
  const pcSlot = PC_SLOT_BY_CATEGORY[category.slug] ?? null;
  const { specs, pc } = z
    .object({ specs: specsSchema(rootSlug), pc: pcSchema(pcSlot) })
    .parse({ specs: input.specs, pc: input.pc }) as { specs: Record<string, unknown>; pc: Record<string, unknown> };

  // Drop empty spec values
  const cleanSpecs = Object.fromEntries(Object.entries(specs).filter(([, v]) => v !== undefined)) as Prisma.InputJsonObject;

  // SKUs must be unique across the whole shop
  const clash = await prisma.productVariant.findFirst({
    where: { sku: { in: input.variants.map((v) => v.sku) }, ...(productId ? { productId: { not: productId } } : {}) },
    select: { sku: true },
  });
  if (clash) {
    const index = input.variants.findIndex((v) => v.sku === clash.sku);
    throw new z.ZodError([{ code: "custom", path: ["variants", index, "sku"], message: `SKU ${clash.sku} is already used`, input: clash.sku }]);
  }

  // Cached "from" price used by catalog filters and sorting
  const minPrice = Math.min(...input.variants.map((v) => v.discountPrice ?? v.price));

  const data = {
    title: input.title,
    model: input.model,
    description: input.description,
    warrantyMonths: input.warrantyMonths,
    isActive: input.isActive,
    specs: cleanSpecs,
    minPrice,
    category: { connect: { id: category.id } },
    brand: { connect: { id: brand.id } },
    // PC fields: only the ones this slot uses, everything else cleared
    pcSlot,
    socket: (pc.socket as string) ?? null,
    ramType: (pc.ramType as string) ?? null,
    formFactor: (pc.formFactor as string) ?? null,
    tdpWatts: (pc.tdpWatts as number) ?? null,
    gpuLengthMm: (pc.gpuLengthMm as number) ?? null,
    psuWatts: (pc.psuWatts as number) ?? null,
    caseMaxGpuMm: (pc.caseMaxGpuMm as number) ?? null,
    supportedFormFactors: (pc.supportedFormFactors as string[]) ?? [],
  } satisfies Prisma.ProductUpdateInput;

  return data;
}

// "Black / 256GB", "256GB", or "Default"
function variantName(v: { color?: string; storage?: string }) {
  return [v.color, v.storage].filter(Boolean).join(" / ") || "Default";
}

function variantData(v: ProductInput["variants"][number], index: number) {
  return {
    name: variantName(v),
    color: v.color ?? null,
    storage: v.storage ?? null,
    sku: v.sku,
    price: v.price,
    discountPrice: v.discountPrice ?? null,
    stock: v.stock,
    isDefault: index === 0, // the first variant is the one shown first
  };
}

// "Asus ROG Strix G16!" -> "asus-rog-strix-g16", plus "-2", "-3"... if taken
async function uniqueSlug(title: string) {
  const base =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "product";
  let slug = base;
  for (let n = 2; await prisma.product.findUnique({ where: { slug }, select: { id: true } }); n++) slug = `${base}-${n}`;
  return slug;
}

export async function createProduct(sellerId: string, input: ProductInput) {
  const data = await prepare(input, null);
  const product = await prisma.product.create({
    data: {
      ...data,
      slug: await uniqueSlug(input.title),
      seller: { connect: { id: sellerId } },
      variants: { create: input.variants.map(variantData) },
      images: {
        create: input.images.map((img, position) => ({ url: img.url, publicId: img.publicId ?? null, altText: input.title, position })),
      },
    },
    select: { id: true, slug: true },
  });
  clearCache();
  return product;
}

export async function updateProduct(sellerId: string, productId: string, input: ProductInput) {
  const existing = await findOwnProduct(sellerId, productId);
  const data = await prepare(input, productId);

  // Variants: update the ones that were kept, create new ones, delete removed ones
  const existingIds = new Set(existing.variants.map((v) => v.id));
  for (const v of input.variants) {
    if (v.id && !existingIds.has(v.id)) throw new AppError(400, "A variant does not belong to this product.");
  }
  const keptIds = new Set(input.variants.map((v) => v.id).filter(Boolean));
  const removedVariantIds = existing.variants.filter((v) => !keptIds.has(v.id)).map((v) => v.id);

  // Images: Cloudinary files of removed images are deleted after saving
  const keptUrls = new Set(input.images.map((i) => i.url));
  const removedPublicIds = existing.images.filter((i) => !keptUrls.has(i.url) && i.publicId).map((i) => i.publicId!);

  // All changes in one transaction: either everything is saved or nothing is
  await prisma.$transaction(async (tx) => {
    await tx.product.update({ where: { id: productId }, data });

    if (removedVariantIds.length) await tx.productVariant.deleteMany({ where: { id: { in: removedVariantIds } } });
    for (const [index, v] of input.variants.entries()) {
      if (v.id) await tx.productVariant.update({ where: { id: v.id }, data: variantData(v, index) });
      else await tx.productVariant.create({ data: { ...variantData(v, index), productId } });
    }

    // Images: simplest to replace the list (the order decides the main image)
    await tx.productImage.deleteMany({ where: { productId } });
    await tx.productImage.createMany({
      data: input.images.map((img, position) => ({
        productId,
        url: img.url,
        publicId: img.publicId ?? null,
        altText: input.title,
        position,
      })),
    });
  }, { timeout: 20_000 }); // the database is remote, so allow a little more time

  await deleteImages(removedPublicIds);
  clearCache();
  return { id: productId, slug: existing.slug };
}

// ---------------------------------------------------------------------
// Delete
// ---------------------------------------------------------------------
// A product that was ever ordered is hidden instead of deleted, so the
// order history and reviews stay intact. Otherwise it is deleted for good.
export async function deleteProduct(sellerId: string, productId: string) {
  const product = await findOwnProduct(sellerId, productId);
  const ordered = await prisma.orderItem.count({ where: { variant: { productId } } });

  if (ordered > 0) {
    await prisma.product.update({ where: { id: productId }, data: { isActive: false } });
    clearCache();
    return { deleted: false, hidden: true };
  }

  await prisma.product.delete({ where: { id: productId } });
  await deleteImages(product.images.map((i) => i.publicId).filter((id): id is string => !!id));
  clearCache();
  return { deleted: true, hidden: false };
}
