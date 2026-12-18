// Tells next/image how to build the URL for each image size.
//
// Product photos live on Cloudinary, which can resize and compress them for us.
// We add "w_<width>,f_auto,q_auto" to the URL so the browser downloads a small,
// modern-format (WebP/AVIF) image that fits its screen instead of the full-size upload.
// Other images (the demo placeholders) are used as they are.
export default function imageLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  const marker = "/upload/";
  if (src.includes("res.cloudinary.com") && src.includes(marker)) {
    const [start, rest] = src.split(marker);
    return `${start}${marker}c_limit,w_${width},f_auto,q_${quality ?? "auto"}/${rest}`;
  }
  // Demo placeholders: ask for a square the size of the slot instead of the full 800x800
  if (src.includes("placehold.co")) return src.replace(/\/\d+x\d+\//, `/${width}x${width}/`);
  return src;
}