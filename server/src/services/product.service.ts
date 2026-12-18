// Catalog queries: product list (search + filters + sort + pages), the filter
// options shown in the sidebar, search suggestions and the home page sections.
import { Prisma } from "../generated/prisma/client.js";
import { prisma } from "../utils/prisma.js";
import { AppError } from "../utils/AppError.js";
import { cached } from "../utils/cache.js";
import { buildSpecRows } from "../utils/specs.js";
import { verifiedBuyers } from "./review.service.js";
import type { ProductQuery } from "../validators/product.schemas.js";

// ---------------------------------------------------------------------
// Filter definitions (stored per category in categories.specFields)
// ---------------------------------------------------------------------
export type SpecField = {
  key: string;
  label: string;
  type: "number" | "text" | "boolean";
  unit?: string;
  source?: "spec" | "variant" | "column";
};

// Product columns that may be used as filters (never trust a column name from the URL)
const FILTERABLE_COLUMNS = ["socket", "ramType", "formFactor"] as const;
type FilterableColumn = (typeof FILTERABLE_COLUMNS)[number];
const isFilterableColumn = (key: string): key is FilterableColumn =>
  (FILTERABLE_COLUMNS as readonly string[]).includes(key);

// Spec filters from the URL: { ram_gb: ["16", "32"], cpu: ["Intel Core i7-13620H"] }
export type SpecSelection = Record<string, string[]>;

// ---------------------------------------------------------------------
// Product card: the small summary shown in grids
// ---------------------------------------------------------------------
const cardSelect = {
  id: true,
  title: true,
  slug: true,
  avgRating: true,
  reviewCount: true,
  createdAt: true,
  brand: { select: { name: true, slug: true } },
  images: { orderBy: { position: "asc" }, take: 1, select: { url: true, altText: true } },
  variants: { select: { price: true, discountPrice: true, stock: true } },
} satisfies Prisma.ProductSelect;

type CardRow = Prisma.ProductGetPayload<{ select: typeof cardSelect }>;

export type ProductCard = ReturnType<typeof toCard>;

// Turns a database row into what the product card needs. The card shows the
// cheapest variant ("from" price) and the total stock of all variants.
function toCard(p: CardRow) {
  const cheapest = [...p.variants].sort(
    (a, b) => Number(a.discountPrice ?? a.price) - Number(b.discountPrice ?? b.price),
  )[0];
  const price = Number(cheapest?.price ?? 0);
  const salePrice = cheapest?.discountPrice != null ? Number(cheapest.discountPrice) : null;

  return {
    id: p.id,
    title: p.title,
    slug: p.slug,
    brand: p.brand.name,
    image: p.images[0]?.url ?? null,
    imageAlt: p.images[0]?.altText ?? p.title,
    price, // regular price
    salePrice, // discounted price, or null
    discountPercent: salePrice ? Math.round(((price - salePrice) / price) * 100) : 0,
    rating: p.avgRating,
    reviewCount: p.reviewCount,
    stock: p.variants.reduce((sum, v) => sum + v.stock, 0),
    hasVariants: p.variants.length > 1,
  };
}

// ---------------------------------------------------------------------
// Building the WHERE clause
// ---------------------------------------------------------------------

// A category and its subcategories, so "Laptops" also shows "Gaming Laptops"
async function findCategory(slug: string) {
  const category = await prisma.category.findUnique({
    where: { slug },
    include: {
      parent: { select: { name: true, slug: true } },
      children: { orderBy: { sortOrder: "asc" }, select: { id: true, name: true, slug: true } },
    },
  });
  if (!category) throw new AppError(404, "Category not found.");
  return category;
}

// Filters that don't depend on the sidebar: active, category, search text
function baseWhere(categoryIds: string[] | null, q?: string): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = { isActive: true };
  if (categoryIds) where.categoryId = { in: categoryIds };
  if (q) {
    // Search by product name, model, brand or category name (case-insensitive)
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { model: { contains: q, mode: "insensitive" } },
      { brand: { name: { contains: q, mode: "insensitive" } } },
      { category: { name: { contains: q, mode: "insensitive" } } },
    ];
  }
  return where;
}

// One spec filter -> a Prisma condition. Several values of the same filter
// are OR-ed ("16GB or 32GB"); different filters are AND-ed together.
function specCondition(field: SpecField, values: string[]): Prisma.ProductWhereInput | null {
  if (values.length === 0) return null;
  const source = field.source ?? "spec";

  if (source === "variant") {
    if (field.key !== "storage" && field.key !== "color") return null;
    return { variants: { some: { [field.key]: { in: values } } } };
  }

  if (source === "column") {
    return isFilterableColumn(field.key) ? { [field.key]: { in: values } } : null;
  }

  // JSON specs: convert the URL text to the right type first
  const typed = values
    .map((v) => (field.type === "number" ? Number(v) : field.type === "boolean" ? v === "true" : v))
    .filter((v) => !(typeof v === "number" && Number.isNaN(v)));
  return { OR: typed.map((value) => ({ specs: { path: [field.key], equals: value } })) };
}

// ---------------------------------------------------------------------
// GET /api/products
// ---------------------------------------------------------------------
export function listProducts(query: ProductQuery, specs: SpecSelection) {
  // Category and search pages are the busiest requests: remember each answer for 30 seconds.
  // (Any product, stock or review change calls clearCache, so shoppers rarely see stale data.)
  return cached(`list:${JSON.stringify([query, specs])}`, 30_000, () => loadProducts(query, specs));
}

async function loadProducts(query: ProductQuery, specs: SpecSelection) {
  const category = query.category ? await findCategory(query.category) : null;
  const categoryIds = category ? [category.id, ...category.children.map((c) => c.id)] : null;
  const fields = (category?.specFields as SpecField[] | null) ?? [];

  const and: Prisma.ProductWhereInput[] = [baseWhere(categoryIds, query.q)];

  if (query.brand.length) and.push({ brand: { slug: { in: query.brand } } });
  if (query.minPrice != null) and.push({ minPrice: { gte: query.minPrice } });
  if (query.maxPrice != null) and.push({ minPrice: { lte: query.maxPrice } });
  if (query.rating) and.push({ avgRating: { gte: query.rating } });
  if (query.inStock) and.push({ variants: { some: { stock: { gt: 0 } } } });
  if (query.onSale) and.push({ variants: { some: { discountPrice: { not: null } } } });

  // Spec filters are only accepted if the category defines them
  for (const field of fields) {
    const condition = specCondition(field, specs[field.key] ?? []);
    if (condition) and.push(condition);
  }

  const where: Prisma.ProductWhereInput = { AND: and };

  // Sorting; "id" at the end keeps the order stable between pages
  const sortOptions: Record<ProductQuery["sort"], Prisma.ProductOrderByWithRelationInput[]> = {
    newest: [{ createdAt: "desc" }],
    price_asc: [{ minPrice: "asc" }],
    price_desc: [{ minPrice: "desc" }],
    rating: [{ avgRating: "desc" }, { reviewCount: "desc" }],
  };
  const orderBy = [...sortOptions[query.sort], { id: "asc" as const }];

  // Count and page in parallel
  const [total, rows] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy,
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      select: cardSelect,
    }),
  ]);

  return {
    products: rows.map(toCard),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

// ---------------------------------------------------------------------
// GET /api/products/filters  -> the options shown in the filter sidebar
// ---------------------------------------------------------------------

// Sorts option values: numbers 8 < 16 < 32, sizes 128GB < 512GB < 1TB, text A-Z
function sizeInGb(value: string): number | null {
  const m = /^(\d+(?:\.\d+)?)\s*(GB|TB)$/i.exec(value);
  if (!m) return null;
  return Number(m[1]) * (m[2].toUpperCase() === "TB" ? 1024 : 1);
}
function compareValues(a: string, b: string) {
  const na = Number(a);
  const nb = Number(b);
  if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
  const sa = sizeInGb(a);
  const sb = sizeInGb(b);
  if (sa != null && sb != null) return sa - sb;
  return a.localeCompare(b);
}

export function getFilterOptions(categorySlug: string | undefined, q: string | undefined) {
  // Cached for a minute: every visitor of a category asks for the same options
  return cached(`filters:${categorySlug ?? ""}:${q ?? ""}`, 60_000, async () => {
    const category = categorySlug ? await findCategory(categorySlug) : null;
    const categoryIds = category ? [category.id, ...category.children.map((c) => c.id)] : null;
    const fields = (category?.specFields as SpecField[] | null) ?? [];

    // Load just the fields needed to build the options
    const products = await prisma.product.findMany({
      where: baseWhere(categoryIds, q),
      select: {
        specs: true,
        minPrice: true,
        socket: true,
        ramType: true,
        formFactor: true,
        brand: { select: { name: true, slug: true } },
        variants: { select: { storage: true, color: true } },
      },
    });

    // Brands with how many products each has
    const brandCounts = new Map<string, { name: string; slug: string; count: number }>();
    for (const p of products) {
      const entry = brandCounts.get(p.brand.slug) ?? { ...p.brand, count: 0 };
      entry.count++;
      brandCounts.set(p.brand.slug, entry);
    }

    // For every spec filter, the distinct values with product counts
    const specFilters = fields.map((field) => {
      const counts = new Map<string, number>();
      for (const p of products) {
        let values: unknown[] = [];
        if (field.source === "variant") values = p.variants.map((v) => v[field.key as "storage" | "color"]);
        else if (field.source === "column") values = isFilterableColumn(field.key) ? [p[field.key]] : [];
        else values = [(p.specs as Record<string, unknown>)?.[field.key]];

        // count each value once per product
        for (const v of new Set(values.filter((v) => v !== null && v !== undefined).map(String))) {
          counts.set(v, (counts.get(v) ?? 0) + 1);
        }
      }
      const options = [...counts.entries()]
        .map(([value, count]) => ({ value, count }))
        .sort((a, b) => compareValues(a.value, b.value));
      return { key: field.key, label: field.label, type: field.type, unit: field.unit ?? null, options };
    });

    const prices = products.map((p) => Number(p.minPrice));

    return {
      category: category
        ? {
            name: category.name,
            slug: category.slug,
            description: category.description,
            parent: category.parent,
            children: category.children,
          }
        : null,
      brands: [...brandCounts.values()].sort((a, b) => a.name.localeCompare(b.name)),
      price: { min: prices.length ? Math.min(...prices) : 0, max: prices.length ? Math.max(...prices) : 0 },
      specs: specFilters.filter((f) => f.options.length > 0),
    };
  });
}

// ---------------------------------------------------------------------
// GET /api/products/suggest?q=  -> quick results under the search bar
// ---------------------------------------------------------------------
export async function suggest(q: string) {
  const [products, brands, categories] = await Promise.all([
    prisma.product.findMany({
      where: baseWhere(null, q),
      orderBy: [{ reviewCount: "desc" }, { createdAt: "desc" }],
      take: 6,
      select: cardSelect,
    }),
    prisma.brand.findMany({
      where: { name: { contains: q, mode: "insensitive" } },
      take: 3,
      select: { name: true, slug: true },
    }),
    prisma.category.findMany({
      where: { name: { contains: q, mode: "insensitive" } },
      take: 3,
      select: { name: true, slug: true },
    }),
  ]);
  return { products: products.map(toCard), brands, categories };
}

// ---------------------------------------------------------------------
// GET /api/home  -> all home page sections in one request (cached 60 s)
// ---------------------------------------------------------------------
export function getHomeData() {
  return cached("home", 60_000, async () => {
    const [categories, productCounts, discounted, newest, brands] = await Promise.all([
      prisma.category.findMany({
        where: { parentId: null },
        orderBy: { sortOrder: "asc" },
        select: { id: true, name: true, slug: true, imageUrl: true, children: { select: { id: true } } },
      }),
      prisma.product.groupBy({ by: ["categoryId"], where: { isActive: true }, _count: { _all: true } }),
      // Deals: products that have at least one variant on sale
      prisma.product.findMany({
        where: { isActive: true, variants: { some: { discountPrice: { not: null } } } },
        select: cardSelect,
      }),
      prisma.product.findMany({
        where: { isActive: true },
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        take: 8,
        select: cardSelect,
      }),
      prisma.brand.findMany({
        select: { name: true, slug: true, logoUrl: true, _count: { select: { products: true } } },
      }),
    ]);

    // Product count per top-level category (its own + its subcategories')
    const countByCategory = new Map(productCounts.map((c) => [c.categoryId, c._count._all]));
    const categoryCards = categories.map((c) => ({
      name: c.name,
      slug: c.slug,
      imageUrl: c.imageUrl,
      productCount: [c.id, ...c.children.map((ch) => ch.id)].reduce((sum, id) => sum + (countByCategory.get(id) ?? 0), 0),
    }));

    return {
      categories: categoryCards,
      deals: discounted
        .map(toCard)
        .filter((p) => p.discountPercent > 0)
        .sort((a, b) => b.discountPercent - a.discountPercent)
        .slice(0, 8),
      newArrivals: newest.map(toCard),
      topBrands: brands
        .map((b) => ({ name: b.name, slug: b.slug, logoUrl: b.logoUrl, productCount: b._count.products }))
        .sort((a, b) => b.productCount - a.productCount)
        .slice(0, 10),
    };
  });
}

// ---------------------------------------------------------------------
// Product page and compare page
// ---------------------------------------------------------------------

// Everything the product page shows about one product
const detailSelect = {
  id: true,
  title: true,
  slug: true,
  model: true,
  description: true,
  warrantyMonths: true,
  specs: true,
  avgRating: true,
  reviewCount: true,
  categoryId: true,
  socket: true,
  ramType: true,
  formFactor: true,
  tdpWatts: true,
  gpuLengthMm: true,
  psuWatts: true,
  caseMaxGpuMm: true,
  supportedFormFactors: true,
  brand: { select: { name: true, slug: true } },
  category: {
    select: { id: true, name: true, slug: true, parentId: true, parent: { select: { name: true, slug: true } } },
  },
  seller: { select: { storeName: true, slug: true } },
  images: { orderBy: { position: "asc" }, select: { id: true, url: true, altText: true } },
  variants: {
    orderBy: [{ isDefault: "desc" }, { price: "asc" }],
    select: { id: true, name: true, color: true, storage: true, price: true, discountPrice: true, stock: true, isDefault: true },
  },
} satisfies Prisma.ProductSelect;

type DetailRow = Prisma.ProductGetPayload<{ select: typeof detailSelect }>;

// Shapes a product row for the client (Decimal -> number, specs -> table rows)
function toDetail(p: DetailRow) {
  return {
    id: p.id,
    title: p.title,
    slug: p.slug,
    model: p.model,
    description: p.description,
    warrantyMonths: p.warrantyMonths,
    rating: p.avgRating,
    reviewCount: p.reviewCount,
    brand: p.brand,
    category: { name: p.category.name, slug: p.category.slug, parent: p.category.parent },
    seller: p.seller,
    images: p.images,
    variants: p.variants.map((v) => ({
      id: v.id,
      name: v.name,
      color: v.color,
      storage: v.storage,
      price: Number(v.price),
      salePrice: v.discountPrice != null ? Number(v.discountPrice) : null,
      stock: v.stock,
      isDefault: v.isDefault,
    })),
    specs: buildSpecRows(p.specs, p),
  };
}

// GET /api/products/:slug -> product, rating breakdown and related products
export function getProductDetail(slug: string) {
  // Product pages are read far more often than they change: remember for 30 seconds
  // (stock, price and review changes call clearCache).
  return cached(`detail:${slug}`, 30_000, () => loadProductDetail(slug));
}

async function loadProductDetail(slug: string) {
  const product = await prisma.product.findFirst({ where: { slug, isActive: true }, select: detailSelect });
  if (!product) throw new AppError(404, "Product not found.");

  const [ratingGroups, related] = await Promise.all([
    // How many 5-star, 4-star, ... reviews
    prisma.review.groupBy({ by: ["rating"], where: { productId: product.id }, _count: { _all: true } }),
    // Related products: same category, best rated first
    prisma.product.findMany({
      where: { isActive: true, categoryId: product.categoryId, id: { not: product.id } },
      orderBy: [{ avgRating: "desc" }, { createdAt: "desc" }, { id: "asc" }],
      take: 8,
      select: cardSelect,
    }),
  ]);

  const ratingBreakdown = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: ratingGroups.find((g) => g.rating === stars)?._count._all ?? 0,
  }));

  return { product: toDetail(product), ratingBreakdown, related: related.map(toCard) };
}

// GET /api/products/:slug/reviews?page= -> newest reviews first, 5 per page
export async function getReviews(slug: string, page: number) {
  const product = await prisma.product.findUnique({ where: { slug }, select: { id: true } });
  if (!product) throw new AppError(404, "Product not found.");

  const limit = 5;
  const [total, rows] = await Promise.all([
    prisma.review.count({ where: { productId: product.id } }),
    prisma.review.findMany({
      where: { productId: product.id },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        rating: true,
        title: true,
        comment: true,
        createdAt: true,
        userId: true,
        user: { select: { name: true } },
      },
    }),
  ]);

  // "Verified purchase": the reviewer has a delivered order with this product
  const verified = await verifiedBuyers(product.id, rows.map((r) => r.userId));

  return {
    // Only first name + initial of the reviewer is shown, e.g. "Rahim K."
    reviews: rows.map(({ user, userId, ...r }) => ({
      ...r,
      author: shortName(user.name),
      verified: verified.has(userId),
    })),
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

function shortName(name: string) {
  const [first, last] = name.trim().split(/\s+/);
  return last ? `${first} ${last[0]}.` : first;
}

// GET /api/products/compare?slugs=a,b,c
// Up to 3 products of the same category, with their specs lined up row by row.
export async function compareProducts(slugs: string[]) {
  const rows = await prisma.product.findMany({
    where: { slug: { in: slugs }, isActive: true },
    select: detailSelect,
  });
  // Keep the order the user picked
  const products = slugs.map((s) => rows.find((p) => p.slug === s)).filter((p) => p !== undefined);
  if (products.length === 0) throw new AppError(404, "None of these products were found.");

  // "Same category" means the same top-level category (Gaming Laptops and MacBooks are both Laptops)
  const topCategory = (p: DetailRow) => p.category.parentId ?? p.category.id;
  if (new Set(products.map(topCategory)).size > 1) {
    throw new AppError(400, "You can only compare products from the same category.");
  }

  const details = products.map(toDetail);

  // Every spec label any of the products has, in first-seen order
  const labels: string[] = [];
  for (const d of details) for (const s of d.specs) if (!labels.includes(s.label)) labels.push(s.label);

  const general = [
    { label: "Brand", values: details.map((d) => d.brand.name) },
    { label: "Model", values: details.map((d) => d.model) },
    { label: "Warranty", values: details.map((d) => (d.warrantyMonths ? `${d.warrantyMonths} months` : "No warranty")) },
    { label: "Sold by", values: details.map((d) => d.seller.storeName) },
  ];
  const specRows = labels.map((label) => ({
    label,
    values: details.map((d) => d.specs.find((s) => s.label === label)?.value ?? null),
  }));

  // A row is "different" when the products don't all have the same value
  const table = [...general, ...specRows].map((row) => ({
    ...row,
    different: new Set(row.values.map((v) => v ?? "-")).size > 1,
  }));

  const category = products[0].category.parent ?? { name: products[0].category.name, slug: products[0].category.slug };
  return {
    category,
    // The header of each column looks like a product card
    products: details.map((d) => {
      const cheapest = [...d.variants].sort((a, b) => (a.salePrice ?? a.price) - (b.salePrice ?? b.price))[0];
      return {
        id: d.id,
        slug: d.slug,
        title: d.title,
        image: d.images[0]?.url ?? null,
        price: cheapest.price,
        salePrice: cheapest.salePrice,
        hasVariants: d.variants.length > 1,
        rating: d.rating,
        reviewCount: d.reviewCount,
        stock: d.variants.reduce((sum, v) => sum + v.stock, 0),
      };
    }),
    rows: table,
  };
}