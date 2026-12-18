// The payment methods offered at checkout. All online methods are SIMULATED.
import type { PaymentMethodKey } from "@/lib/types";

export type MethodInfo = {
  key: PaymentMethodKey;
  label: string;
  description: string;
  online: boolean; // true = goes to the demo payment page
  color: string; // accent colour of the demo payment page
};

export const PAYMENT_METHODS: MethodInfo[] = [
  {
    key: "CASH_ON_DELIVERY",
    label: "Cash on Delivery",
    description: "Pay in cash when the parcel arrives.",
    online: false,
    color: "#16a34a",
  },
  {
    key: "MOCK_CARD",
    label: "Credit / Debit card",
    description: "Visa or Mastercard (demo payment).",
    online: true,
    color: "#2563eb",
  },
  {
    key: "BKASH",
    label: "bKash",
    description: "Pay from your bKash wallet (demo payment).",
    online: true,
    color: "#d6246e",
  },
  {
    key: "NAGAD",
    label: "Nagad",
    description: "Pay from your Nagad wallet (demo payment).",
    online: true,
    color: "#ea6c1a",
  },
];

export const methodInfo = (key: PaymentMethodKey) => PAYMENT_METHODS.find((m) => m.key === key)!;
