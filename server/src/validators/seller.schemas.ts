import { z } from "zod";
import { bdPhone, optionalText } from "./common.js";

export const sellerApplicationSchema = z.object({
  storeName: z.string().trim().min(3, "Shop name must be at least 3 characters").max(60),
  phone: bdPhone,
  address: z.string().trim().min(10, "Enter the full shop address").max(250),
  description: optionalText(500),
});

export const sellerDecisionSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED"]),
});

export type SellerApplicationInput = z.infer<typeof sellerApplicationSchema>;
