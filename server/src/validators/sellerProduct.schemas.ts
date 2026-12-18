import { z } from "zod";

// Empty inputs ("") count as "not filled in"
const blank = (v: unknown) => (v === "" || v === null ? undefined : v);
const optionalText = (max: number) => z.preprocess(blank, z.string().trim().max(max).optional());

// Product images must be hosted on Cloudinary (or the seed's placeholder site),
// so nobody can make the shop show images from random websites.
const imageUrl = z
  .url("Invalid image address")
  .refine(
    (url) => url.startsWith("https://res.cloudinary.com/") || url.startsWith("https://placehold.co/"),
    "Images must be uploaded through the form",
  );

export const variantSchema = z
  .object({
    id: z.string().optional(), // present when editing an existing variant
    color: optionalText(40),
    storage: optionalText(20),
    sku: z
      .string({ error: "SKU is required" })
      .trim()
      .toUpperCase()
      .min(3, "SKU must be at least 3 characters")
      .max(40)
      .regex(/^[A-Z0-9-]+$/, "Use only letters, numbers and dashes"),
    price: z.preprocess(
      blank,
      z.coerce.number({ error: "Enter a price" }).positive("Price must be more than 0").max(10_000_000),
    ),
    discountPrice: z.preprocess(
      blank,
      z.coerce.number().positive("Discount price must be more than 0").max(10_000_000).optional(),
    ),
    stock: z.preprocess(
      blank,
      z.coerce.number({ error: "Enter the stock" }).int("Stock must be a whole number").min(0, "Stock can't be negative").max(100_000),
    ),
  })
  .refine((v) => v.discountPrice === undefined || v.discountPrice < v.price, {
    path: ["discountPrice"],
    message: "Discount price must be lower than the price",
  });

export const productSchema = z
  .object({
    title: z.string().trim().min(3, "Title must be at least 3 characters").max(150),
    model: z.string().trim().min(1, "Model is required").max(80),
    description: z.string().trim().min(20, "Write at least 20 characters").max(5000),
    categoryId: z.string().min(1, "Choose a category"),
    brandId: z.string().min(1, "Choose a brand"),
    warrantyMonths: z.preprocess(blank, z.coerce.number().int().min(0, "Warranty can't be negative").max(120).default(0)),
    isActive: z.boolean().default(true), // false = hidden from the shop
    // Checked in detail by the service, using the chosen category's form
    specs: z.record(z.string(), z.unknown()).default({}),
    pc: z.record(z.string(), z.unknown()).default({}),
    variants: z.array(variantSchema).min(1, "Add at least one variant").max(20, "At most 20 variants"),
    // The first image is the main image
    images: z
      .array(z.object({ url: imageUrl, publicId: z.string().max(200).nullish() }))
      .min(1, "Add at least one image")
      .max(8, "At most 8 images"),
  })
  .superRefine((product, ctx) => {
    // Every SKU and every color + storage combination must be different
    const skus = new Set<string>();
    const combos = new Set<string>();
    product.variants.forEach((v, i) => {
      if (skus.has(v.sku)) ctx.addIssue({ code: "custom", path: ["variants", i, "sku"], message: "This SKU is used twice" });
      skus.add(v.sku);
      if (product.variants.length > 1) {
        const combo = `${v.color ?? ""}|${v.storage ?? ""}`.toLowerCase();
        if (combos.has(combo)) {
          ctx.addIssue({ code: "custom", path: ["variants", i, "color"], message: "Two variants have the same color and storage" });
        }
        combos.add(combo);
      }
    });
  });

export type ProductInput = z.infer<typeof productSchema>;

// PATCH /api/seller/variants/:id/stock
export const stockSchema = z.object({
  stock: z.coerce.number({ error: "Enter the stock" }).int("Stock must be a whole number").min(0, "Stock can't be negative").max(100_000),
});

// GET /api/seller/products?q=&filter=&page=
export const sellerProductQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  filter: z.enum(["all", "low", "out", "hidden"]).default("all"),
  page: z.coerce.number().int().min(1).default(1),
});
