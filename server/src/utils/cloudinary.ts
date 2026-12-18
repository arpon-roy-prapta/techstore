// Uploading and deleting product images on Cloudinary.
// The keys come from server/.env and never reach the browser: the browser
// sends the file to our API, and our API sends it on to Cloudinary.
import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";
import { env } from "../config/env.js";
import { AppError } from "./AppError.js";

export const cloudinaryEnabled = !!(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET);

if (cloudinaryEnabled) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true, // always https URLs
  });
}

export type UploadedImage = { url: string; publicId: string };

// Uploads one image (held in memory) into the "techstore/products" folder.
// Very large photos are scaled down to at most 1600 px wide.
export function uploadImage(file: Buffer): Promise<UploadedImage> {
  if (!cloudinaryEnabled) {
    throw new AppError(503, "Image upload is not set up yet. Add the Cloudinary keys to server/.env.");
  }
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "techstore/products",
        resource_type: "image",
        transformation: [{ width: 1600, crop: "limit" }],
      },
      (error, result?: UploadApiResponse) => {
        if (error || !result) {
          console.error("Cloudinary upload failed:", error);
          reject(new AppError(502, "The image could not be uploaded. Please try again."));
          return;
        }
        resolve({ url: result.secure_url, publicId: result.public_id });
      },
    );
    stream.end(file);
  });
}

// Deletes images that are no longer used. Failures are only logged:
// a leftover file on Cloudinary must not stop the seller from saving.
export async function deleteImages(publicIds: string[]) {
  if (!cloudinaryEnabled || publicIds.length === 0) return;
  try {
    await cloudinary.api.delete_resources(publicIds);
  } catch (error) {
    console.error("Cloudinary delete failed:", error);
  }
}
