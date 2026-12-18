// Reusable Zod rules shared by several forms.
import { z } from "zod";

// Bangladeshi mobile number: 01XXXXXXXXX, optionally with +88 / 88 in front
export const bdPhone = z
  .string()
  .trim()
  .regex(/^(\+?88)?01[3-9]\d{8}$/, "Enter a valid Bangladeshi mobile number, e.g. 01712345678");

export const email = z.string().trim().toLowerCase().email("Enter a valid email address").max(120);

// bcrypt only uses the first 72 bytes, so we cap the length there
export const password = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must be at most 72 characters")
  .regex(/[A-Za-z]/, "Password must contain a letter")
  .regex(/[0-9]/, "Password must contain a number");

export const personName = z.string().trim().min(2, "Name must be at least 2 characters").max(80);

// Optional text field: empty string becomes undefined
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));
