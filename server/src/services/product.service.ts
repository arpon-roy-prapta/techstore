// Catalog queries: product list (search + filters + sort + pages), the filter
// options shown in the sidebar, search suggestions and the home page sections.
import { Prisma } from "../generated/prisma/client.js";
import { prisma } from "../utils/prisma.js";
import { AppError } from "../utils/AppError.js";
import { cached } from "../utils/cache.js";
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
export async function listProducts(query: ProductQuery, specs: SpecSelection) {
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
