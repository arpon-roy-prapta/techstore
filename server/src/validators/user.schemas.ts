import { z } from "zod";
import { bdPhone, optionalText, password, personName } from "./common.js";

export const updateProfileSchema = z.object({
  name: personName,
  phone: bdPhone.optional().or(z.literal("").transform(() => undefined)),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword: password,
  })
  .refine((d) => d.currentPassword !== d.newPassword, {
    message: "New password must be different from the current one",
    path: ["newPassword"],
  });

export const addressSchema = z.object({
  fullName: personName,
  phone: bdPhone,
  line1: z.string().trim().min(3, "Enter the street address").max(150),
  line2: optionalText(150),
  city: z.string().trim().min(2, "Enter the city").max(60),
  state: optionalText(60),
  postalCode: z.string().trim().regex(/^\d{4}$/, "Postal code must be 4 digits"),
  country: z.string().trim().min(2).max(60).default("Bangladesh"),
  isDefault: z.boolean().default(false),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type AddressInput = z.infer<typeof addressSchema>;
