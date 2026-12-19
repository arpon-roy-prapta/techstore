// =====================================================================
// ONE-TIME TOOL: copies the demo product photos to our Cloudinary account.
//   npm run images:upload -w server
//
// Reads  prisma/seed-data/imageSources.json  (product title -> openly licensed
//        photo on Wikimedia Commons, with its author and licence)
// Writes prisma/seed-data/productImages.json (product title -> Cloudinary URL)
//        docs/IMAGE_CREDITS.md               (author + licence of every photo)
//
// Why copy them? Our pages then load every photo from Cloudinary (fast,
// resized on the fly), and the shop keeps working even if a source moves.
// You only run this again if you change imageSources.json.
// =====================================================================
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";

type Source = {
  source: string; // direct link to the photo file
  page: string; // the photo's page on Wikimedia Commons
  author: string;
  license: string; // e.g. "CC BY-SA 4.0"
  licenseUrl?: string;
  exact: boolean; // true = photo of this exact model, false = similar product
};

const here = path.dirname(fileURLToPath(import.meta.url));
const sourcesFile = path.join(here, "..", "seed-data", "imageSources.json");
const outFile = path.join(here, "..", "seed-data", "productImages.json");
const creditsFile = path.join(here, "..", "..", "..", "docs", "IMAGE_CREDITS.md");

const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
  throw new Error("Add the CLOUDINARY_* keys to server/.env first.");
}
cloudinary.config({ cloud_name: CLOUDINARY_CLOUD_NAME, api_key: CLOUDINARY_API_KEY, api_secret: CLOUDINARY_API_SECRET, secure: true });

// "ASUS TUF B650-PLUS" -> "asus-tuf-b650-plus" (same as the seed)
const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

// Wikimedia asks every program to say who it is, so we send a User-Agent
async function download(url: string): Promise<Buffer> {
  for (let attempt = 1; attempt <= 5; attempt++) {
    const res = await fetch(url, { headers: { "User-Agent": "TechStoreUniProject/1.0 (student demo)" } });
    if (res.ok) return Buffer.from(await res.arrayBuffer());
    if (res.status !== 429 && res.status < 500) throw new Error(`Download failed (${res.status}): ${url}`);
    await new Promise((r) => setTimeout(r, attempt * 5000)); // busy: wait and retry
  }
  throw new Error(`Download kept failing: ${url}`);
}

// Uploads into techstore/seed/<product-slug>; running again overwrites the same file
function upload(file: Buffer, publicId: string): Promise<UploadApiResponse> {
  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        { folder: "techstore/seed", public_id: publicId, overwrite: true, resource_type: "image", transformation: [{ width: 1600, height: 1600, crop: "limit" }] },
        (error, result) => (error || !result ? reject(error) : resolve(result)),
      )
      .end(file);
  });
}

async function main() {
  const sources: Record<string, Source> = JSON.parse(fs.readFileSync(sourcesFile, "utf8"));
  const existing: Record<string, string> = fs.existsSync(outFile) ? JSON.parse(fs.readFileSync(outFile, "utf8")) : {};
  const result: Record<string, string> = {};
  // The same photo may be used for similar products: download it only once
  const downloaded = new Map<string, Buffer>();

  for (const [title, s] of Object.entries(sources)) {
    const slug = slugify(title);
    if (existing[title]?.includes(`/techstore/seed/${slug}`) && process.argv[2] !== "--all") {
      result[title] = existing[title]; // already uploaded earlier
      continue;
    }
    let file = downloaded.get(s.source);
    if (!file) {
      file = await download(s.source);
      downloaded.set(s.source, file);
      await new Promise((r) => setTimeout(r, 1500)); // be polite to Wikimedia
    }
    const uploaded = await upload(file, slug);
    result[title] = uploaded.secure_url;
    console.log(`uploaded ${title}`);
    fs.writeFileSync(outFile, JSON.stringify(result, null, 2) + "\n"); // save progress as we go
  }
  fs.writeFileSync(outFile, JSON.stringify(result, null, 2) + "\n");

  // Credits page for the report: every photo, its author and licence
  const rows = Object.entries(sources)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([title, s]) => {
      const author = s.author.replace(/\|/g, "/") || "Unknown";
      const licence = s.licenseUrl ? `[${s.license}](${s.licenseUrl})` : s.license;
      return `| ${title} | [photo](${s.page}) | ${author} | ${licence} | ${s.exact ? "Yes" : "No, similar product"} |`;
    });
  const exactCount = Object.values(sources).filter((s) => s.exact).length;
  fs.writeFileSync(
    creditsFile,
    `# Product image credits

The demo product photos come from [Wikimedia Commons](https://commons.wikimedia.org) and are used under
the licence shown for each one (Creative Commons or public domain). They were copied to the project's
Cloudinary account (folder \`techstore/seed\`) by \`server/prisma/tools/upload-product-images.ts\`.
Some photos were resized; nothing else was changed.

**${exactCount} of ${rows.length}** products show a photo of the exact model. The others show a photo of a
similar product of the same kind (for example another graphics card or power supply), because no freely
licensed photo of that exact model exists. Sellers can replace any photo from the seller dashboard.

| Product | Source | Author | Licence | Exact model? |
| --- | --- | --- | --- | --- |
${rows.join("\n")}
`,
  );
  console.log(`Done: ${Object.keys(result).length} products. Wrote productImages.json and docs/IMAGE_CREDITS.md`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
