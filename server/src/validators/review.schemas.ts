import { z } from "zod";

// PUT /api/products/:slug/review
export const reviewSchema = z.object({
  rating: z.coerce.number("Choose a rating").int().min(1, "Choose 1 to 5 stars").max(5, "Choose 1 to 5 stars"),
  title: z
    .string()
    .trim()
    .max(100, "Keep the title under 100 characters")
    .optional()
    .transform((v) => v || undefined),
  comment: z
    .string("Write a few words about the product")
    .trim()
    .min(10, "Write at least 10 characters")
    .max(2000, "Keep the review under 2,000 characters"),
});

export type ReviewInput = z.infer<typeof reviewSchema>;
