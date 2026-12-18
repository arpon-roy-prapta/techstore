// Admin panel: users (block / unblock), categories and brands.
// (Seller approvals are in seller.service.ts, orders in order.service.ts.)
import type { Prisma } from "../generated/prisma/client.js";
import type { Role } from "../generated/prisma/enums.js";
import { prisma } from "../utils/prisma.js";
import { AppError } from "../utils/AppError.js";
import { clearCache } from "../utils/cache.js";

// "PC Components!" -> "pc-components"
function toSlug(name: string) {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "item"
  );
}

// ---------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------

const USERS_PER_PAGE = 15;

export async function listUsers(query: { q?: string; role: Role | "ALL"; status: "all" | "active" | "blocked"; page: number }) {
  const where: Prisma.UserWhereInput = {};
  if (query.role !== "ALL") where.role = query.role;
  if (query.status === "active") where.isActive = true;
  if (query.status === "blocked") where.isActive = false;
  if (query.q) {
    where.OR = [
      { name: { contains: query.q, mode: "insensitive" } },
      { email: { contains: query.q, mode: "insensitive" } },
      { phone: { contains: query.q } },
    ];
  }

  const [total, rows] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * USERS_PER_PAGE,
      take: USERS_PER_PAGE,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
        sellerProfile: { select: { storeName: true, status: true } },
        _count: { select: { orders: true } },
      },
    }),
  ]);

  return {
    users: rows.map(({ _count, ...u }) => ({ ...u, orderCount: _count.orders })),
    pagination: { page: query.page, limit: USERS_PER_PAGE, total, totalPages: Math.max(1, Math.ceil(total / USERS_PER_PAGE)) },
  };
}

// Block or unblock an account. A blocked user can't log in, and their
// current session stops working (requireAuth checks isActive on every request).
export async function setUserActive(adminId: string, userId: string, isActive: boolean) {
  if (userId === adminId) throw new AppError(400, "You can't block your own account.");
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
  if (!user) throw new AppError(404, "User not found.");
  if (user.role === "ADMIN") throw new AppError(400, "Admin accounts can't be blocked here.");

  return prisma.user.update({
    where: { id: userId },
    data: { isActive },
    select: { id: true, isActive: true },
  });
}

// ---------------------------------------------------------------------
// Categories (two levels: top-level and subcategories)
// ---------------------------------------------------------------------

export async function listCategories() {
  const rows = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      parentId: true,
      _count: { select: { products: true, children: true } },
    },
  });
  const shape = (c: (typeof rows)[number]) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    parentId: c.parentId,
    productCount: c._count.products,
    childCount: c._count.children,
  });
  // Top-level categories, each with its subcategories
  return rows
    .filter((c) => !c.parentId)
    .map((c) => ({ ...shape(c), children: rows.filter((s) => s.parentId === c.id).map(shape) }));
}

type CategoryInput = { name: string; parentId?: string; description?: string };

async function checkParent(parentId: string | undefined, selfId?: string) {
  if (!parentId) return;
  if (parentId === selfId) throw new AppError(400, "A category can't be its own parent.");
  const parent = await prisma.category.findUnique({ where: { id: parentId }, select: { parentId: true } });
  if (!parent) throw new AppError(400, "The parent category doesn't exist.");
  if (parent.parentId) throw new AppError(400, "Subcategories can only go under a top-level category.");
  if (selfId && (await prisma.category.count({ where: { parentId: selfId } })) > 0) {
    throw new AppError(400, "This category has subcategories, so it must stay top-level.");
  }
}

async function uniqueCategorySlug(name: string, ignoreId?: string) {
  const base = toSlug(name);
  let slug = base;
  for (let n = 2; ; n++) {
    const taken = await prisma.category.findUnique({ where: { slug }, select: { id: true } });
    if (!taken || taken.id === ignoreId) return slug;
    slug = `${base}-${n}`;
  }
}

export async function createCategory(input: CategoryInput) {
  await checkParent(input.parentId);
  const category = await prisma.category.create({
    data: {
      name: input.name,
      slug: await uniqueCategorySlug(input.name),
      parentId: input.parentId ?? null,
      description: input.description ?? null,
    },
    select: { id: true },
  });
  clearCache();
  return category;
}

export async function updateCategory(id: string, input: CategoryInput) {
  const existing = await prisma.category.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw new AppError(404, "Category not found.");
  await checkParent(input.parentId, id);
  const category = await prisma.category.update({
    where: { id },
    data: {
      name: input.name,
      slug: await uniqueCategorySlug(input.name, id),
      parentId: input.parentId ?? null,
      description: input.description ?? null,
    },
    select: { id: true },
  });
  clearCache();
  return category;
}

// Only empty categories can be deleted, so no product is left without a category
export async function deleteCategory(id: string) {
  const category = await prisma.category.findUnique({
    where: { id },
    select: { _count: { select: { products: true, children: true } } },
  });
  if (!category) throw new AppError(404, "Category not found.");
  if (category._count.children > 0) throw new AppError(409, "Delete or move its subcategories first.");
  if (category._count.products > 0) {
    throw new AppError(409, `This category still has ${category._count.products} product(s). Move them first.`);
  }
  await prisma.category.delete({ where: { id } });
  clearCache();
}

// ---------------------------------------------------------------------
// Brands
// ---------------------------------------------------------------------

export async function listBrands() {
  const rows = await prisma.brand.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, slug: true, _count: { select: { products: true } } },
  });
  return rows.map(({ _count, ...b }) => ({ ...b, productCount: _count.products }));
}

async function checkBrandName(name: string, ignoreId?: string) {
  // Same name (any capitals) or the same URL slug counts as taken
  const taken = await prisma.brand.findFirst({
    where: {
      OR: [{ name: { equals: name, mode: "insensitive" } }, { slug: toSlug(name) }],
      ...(ignoreId ? { id: { not: ignoreId } } : {}),
    },
    select: { id: true },
  });
  if (taken) throw new AppError(409, `There is already a brand called "${name}".`);
}

export async function createBrand(name: string) {
  await checkBrandName(name);
  const brand = await prisma.brand.create({ data: { name, slug: toSlug(name) }, select: { id: true } });
  clearCache();
  return brand;
}

export async function updateBrand(id: string, name: string) {
  const existing = await prisma.brand.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw new AppError(404, "Brand not found.");
  await checkBrandName(name, id);
  const brand = await prisma.brand.update({ where: { id }, data: { name, slug: toSlug(name) }, select: { id: true } });
  clearCache();
  return brand;
}

export async function deleteBrand(id: string) {
  const brand = await prisma.brand.findUnique({ where: { id }, select: { _count: { select: { products: true } } } });
  if (!brand) throw new AppError(404, "Brand not found.");
  if (brand._count.products > 0) {
    throw new AppError(409, `This brand still has ${brand._count.products} product(s), so it can't be deleted.`);
  }
  await prisma.brand.delete({ where: { id } });
  clearCache();
}
