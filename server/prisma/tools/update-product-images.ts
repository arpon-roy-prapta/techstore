// =====================================================================
// Puts the real demo photos on products that still show placeholder images.
//   npm run db:images            (from the project root)
//
// Unlike the seed, this changes ONLY image rows. Users, orders, reviews and
// everything else stay as they are, so it is safe on the live database.
//
// - Product photos come from prisma/seed-data/productImages.json.
// - A product is only touched while ALL its images are placeholders, so a
//   photo a seller uploaded is never replaced. Running it twice is harmless.
// - Old orders get the new photo too, and each category tile on the home
//   page gets the photo of one of its products.
// =====================================================================
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client.js";
import productImages from "../seed-data/productImages.json" with { type: "json" };

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const isPlaceholder = (url: string | null) => !url || url.includes("placehold.co");

async function main() {
  const host = new URL(process.env.DATABASE_URL ?? "postgres://unknown").host;
  console.log(`Updating product images on database host: ${host}`);
  let updated = 0;
  let skipped = 0;

  for (const [title, url] of Object.entries(productImages as Record<string, string>)) {
    const product = await prisma.product.findUnique({ where: { slug: slugify(title) }, include: { images: true } });
    if (!product) continue; // product not in this database
    if (!product.images.every((img) => isPlaceholder(img.url))) {
      skipped++; // already has a real photo (ours, or one a seller uploaded): leave it alone
      continue;
    }
    // Replace the placeholders with the photo, and show it on old orders too (one transaction)
    await prisma.$transaction([
      prisma.productImage.deleteMany({ where: { productId: product.id } }),
      prisma.productImage.create({ data: { productId: product.id, url, altText: product.title, position: 0 } }),
      prisma.orderItem.updateMany({ where: { productId: product.id }, data: { imageUrl: url } }),
    ]);
    updated++;
  }

  // Category tiles: use the photo of the first product found in the category (or its subcategories)
  const categories = await prisma.category.findMany({ include: { children: { select: { id: true } } } });
  let categoriesUpdated = 0;
  for (const cat of categories) {
    if (!isPlaceholder(cat.imageUrl)) continue;
    const image = await prisma.productImage.findFirst({
      where: { position: 0, url: { contains: "res.cloudinary.com" }, product: { categoryId: { in: [cat.id, ...cat.children.map((c) => c.id)] } } },
      orderBy: { product: { createdAt: "asc" } },
    });
    if (!image) continue;
    await prisma.category.update({ where: { id: cat.id }, data: { imageUrl: image.url } });
    categoriesUpdated++;
  }

  console.log(`Done: ${updated} products updated, ${skipped} already had real photos (kept), ${categoriesUpdated} category tiles updated.`);
  console.log("The website shows the new photos within about a minute (its cache expires).");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
