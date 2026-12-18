// A SIMULATED payment gateway. No real money moves and nothing is sent to
// any bank or wallet. It behaves like a real gateway so both outcomes can be
// demonstrated:
//
//   Card   4242 4242 4242 4242 -> success
//          4000 0000 0000 0002 -> "card declined"
//          any other number    -> must pass the Luhn check (real card number
//                                 format), then succeeds
//   bKash / Nagad: OTP 123456  -> success, any other OTP -> "wrong OTP"
//
// The card number is only checked here, in memory. It is NEVER saved or logged.
import crypto from "node:crypto";

export const DEMO_OTP = "123456";
const SUCCESS_CARD = "4242424242424242";
const DECLINED_CARD = "4000000000000002";

export type GatewayResult = { ok: true; transactionId: string } | { ok: false; reason: string };

// The Luhn checksum that every real card number passes
function passesLuhn(number: string): boolean {
  let sum = 0;
  for (let i = 0; i < number.length; i++) {
    let digit = Number(number[number.length - 1 - i]);
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return sum % 10 === 0;
}

// e.g. "TXN-CARD-M4X1K2-9F3A1C"
function newTransactionId(prefix: string): string {
  const time = Date.now().toString(36).toUpperCase();
  const random = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `TXN-${prefix}-${time}-${random}`;
}

// Waits a little, like a real gateway would
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function chargeCard(cardNumber: string): Promise<GatewayResult> {
  await delay(400);
  if (cardNumber === DECLINED_CARD) return { ok: false, reason: "Your card was declined by the bank. No money was taken." };
  if (cardNumber !== SUCCESS_CARD && !passesLuhn(cardNumber)) {
    return { ok: false, reason: "This card number is not valid. Check the number and try again." };
  }
  return { ok: true, transactionId: newTransactionId("CARD") };
}

export async function chargeWallet(wallet: "BKASH" | "NAGAD", otp: string): Promise<GatewayResult> {
  await delay(400);
  if (otp !== DEMO_OTP) return { ok: false, reason: "Wrong OTP. The payment was not completed." };
  return { ok: true, transactionId: newTransactionId(wallet) };
}

// Cash on delivery has no online payment, but gets a reference number too
export function codReference(): string {
  return newTransactionId("COD");
}
