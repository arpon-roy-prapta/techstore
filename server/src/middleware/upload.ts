// Receives image files sent with a form (multipart/form-data).
// Files are kept in memory only long enough to pass them on to Cloudinary.
import multer from "multer";
import { AppError } from "../utils/AppError.js";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

export const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 8 }, // 5 MB per image, 8 images at a time
  fileFilter(_req, file, callback) {
    if (ALLOWED_TYPES.includes(file.mimetype)) callback(null, true);
    else callback(new AppError(400, `"${file.originalname}" is not a JPG, PNG, WebP or AVIF image.`));
  },
}).array("images", 8);

// The browser tells us a file's type, but that can be faked. This checks the
// first bytes of the file ("magic numbers") to make sure it really is an image.
export function looksLikeImage(buffer: Buffer) {
  const starts = (...bytes: number[]) => bytes.every((b, i) => buffer[i] === b);
  const ascii = (from: number, text: string) => buffer.subarray(from, from + text.length).toString("latin1") === text;
  return (
    starts(0xff, 0xd8, 0xff) || // JPEG
    starts(0x89, 0x50, 0x4e, 0x47) || // PNG
    (ascii(0, "RIFF") && ascii(8, "WEBP")) || // WebP
    ascii(4, "ftypavif") // AVIF
  );
}
