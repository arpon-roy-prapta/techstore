// POST /api/checkout/pay
//
// The body depends on the payment method:
//   { addressId, method: "CASH_ON_DELIVERY" }
//   { addressId, method: "MOCK_CARD", card: { name, number, expiry, cvv } }
//   { addressId, method: "BKASH" | "NAGAD", wallet: { phone, otp } }
//
// These rules only check the FORMAT. Whether the (fake) payment succeeds
// is decided by the mock gateway in utils/mockGateway.ts.
import { z } from "zod";
import { bdPhone } from "./common.js";

const addressId = z.string().trim().min(1, "Choose a delivery address");

const cardSchema = z.object({
  name: z.string().trim().min(2, "Enter the name on the card").max(80),
  // Spaces are allowed while typing ("4242 4242 4242 4242"), then removed
  number: z
    .string()
    .transform((v) => v.replace(/\s+/g, ""))
    .pipe(z.string().regex(/^\d{16}$/, "Card number must be 16 digits")),
  expiry: z
    .string()
    .trim()
    .regex(/^(0[1-9]|1[0-2])\/\d{2}$/, "Use MM/YY, e.g. 08/29")
    .refine((v) => {
      // A card is valid until the end of its expiry month
      const [mm, yy] = v.split("/").map(Number);
      const endOfMonth = new Date(2000 + yy, mm, 1); // first day of the NEXT month
      return endOfMonth > new Date();
    }, "This card has expired"),
  cvv: z.string().trim().regex(/^\d{3}$/, "CVV must be 3 digits"),
});

const walletSchema = z.object({
  phone: bdPhone,
  otp: z.string().trim().regex(/^\d{6}$/, "OTP must be 6 digits"),
});

export const paySchema = z.discriminatedUnion("method", [
  z.object({ addressId, method: z.literal("CASH_ON_DELIVERY") }),
  z.object({ addressId, method: z.literal("MOCK_CARD"), card: cardSchema }),
  z.object({ addressId, method: z.literal("BKASH"), wallet: walletSchema }),
  z.object({ addressId, method: z.literal("NAGAD"), wallet: walletSchema }),
]);

export type PayInput = z.infer<typeof paySchema>;
