"use client";

// Product images: upload several at once, remove, and choose the main image.
// The FIRST image in the list is the main image (shown on cards and first on the product page).
import { useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, Star, Trash2 } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { Spinner } from "@/components/ui";

export type ProductImage = { url: string; publicId: string | null };

const MAX_IMAGES = 8;
const MAX_SIZE_MB = 5;

type Props = { images: ProductImage[]; onChange: (images: ProductImage[]) => void; error?: string };

export default function ImageManager({ images, onChange, error }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<string | null>(null); // "Uploading 2 of 3…"
  const [uploadError, setUploadError] = useState("");

  async function upload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploadError("");

    const chosen = [...files].slice(0, MAX_IMAGES - images.length);
    if (chosen.length < files.length) setUploadError(`You can have at most ${MAX_IMAGES} images.`);

    // Check the size in the browser first, so nobody waits for a big upload to fail
    const tooBig = chosen.find((f) => f.size > MAX_SIZE_MB * 1024 * 1024);
    if (tooBig) {
      setUploadError(`"${tooBig.name}" is bigger than ${MAX_SIZE_MB} MB.`);
      return;
    }

    // One file per request: shows progress, and one bad file doesn't lose the others
    let list = images;
    for (const [i, file] of chosen.entries()) {
      setProgress(`Uploading ${i + 1} of ${chosen.length}…`);
      const form = new FormData();
      form.append("images", file);
      try {
        const { images: uploaded } = await api<{ images: ProductImage[] }>("/seller/uploads", { method: "POST", body: form });
        list = [...list, ...uploaded];
        onChange(list);
      } catch (err) {
        setUploadError(err instanceof ApiError ? err.message : "Upload failed.");
        break;
      }
    }
    setProgress(null);
    if (fileInput.current) fileInput.current.value = ""; // allow choosing the same file again
  }

  const makeMain = (index: number) => onChange([images[index], ...images.filter((_, i) => i !== index)]);
  const remove = (index: number) => onChange(images.filter((_, i) => i !== index));

  return (
    <div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {images.map((img, i) => (
          <li key={img.url} className={`relative overflow-hidden rounded-xl border-2 bg-white ${i === 0 ? "border-blue-600" : "border-zinc-200"}`}>
            <div className="relative aspect-square">
              <Image src={img.url} alt={`Product image ${i + 1}`} fill sizes="200px" className="object-contain" />
            </div>
            {i === 0 && (
              <span className="absolute left-2 top-2 rounded-full bg-blue-600 px-2 py-0.5 text-xs font-semibold text-white">Main</span>
            )}
            <div className="flex border-t border-zinc-100">
              {i !== 0 && (
                <button
                  type="button"
                  onClick={() => makeMain(i)}
                  className="flex flex-1 items-center justify-center gap-1 py-1.5 text-xs text-zinc-600 hover:bg-zinc-50 hover:text-blue-600"
                >
                  <Star className="h-3.5 w-3.5" /> Set as main
                </button>
              )}
              <button
                type="button"
                onClick={() => remove(i)}
                className="flex flex-1 items-center justify-center gap-1 py-1.5 text-xs text-zinc-600 hover:bg-red-50 hover:text-red-600"
                aria-label={`Remove image ${i + 1}`}
              >
                <Trash2 className="h-3.5 w-3.5" /> Remove
              </button>
            </div>
          </li>
        ))}

        {images.length < MAX_IMAGES && (
          <li>
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              disabled={!!progress}
              className="flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-zinc-300 text-sm text-zinc-500 hover:border-blue-400 hover:text-blue-600 disabled:cursor-wait"
            >
              {progress ? (
                <>
                  <Spinner small /> {progress}
                </>
              ) : (
                <>
                  <ImagePlus className="h-7 w-7" /> Add images
                </>
              )}
            </button>
          </li>
        )}
      </ul>

      <input
        ref={fileInput}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        multiple
        hidden
        onChange={(e) => upload(e.target.files)}
      />
      <p className="mt-2 text-xs text-zinc-500">
        JPG, PNG, WebP or AVIF, up to {MAX_SIZE_MB} MB each, at most {MAX_IMAGES} images. The main image is shown first in
        the shop.
      </p>
      {(uploadError || error) && <p className="mt-1 text-sm text-red-600">{uploadError || error}</p>}
    </div>
  );
}
