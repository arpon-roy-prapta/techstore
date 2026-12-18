// Step 2: choose how to pay.
import { Banknote, CreditCard, Smartphone } from "lucide-react";
import type { PaymentMethodKey } from "@/lib/types";
import { Button } from "@/components/ui";
import { PAYMENT_METHODS } from "./paymentMethods";

const ICONS = { CASH_ON_DELIVERY: Banknote, MOCK_CARD: CreditCard, BKASH: Smartphone, NAGAD: Smartphone };

type Props = {
  selected: PaymentMethodKey | null;
  onSelect: (m: PaymentMethodKey) => void;
  onBack: () => void;
  onNext: () => void;
};

export default function MethodStep({ selected, onSelect, onBack, onNext }: Props) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-zinc-900">How would you like to pay?</h2>
      <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Payment method">
        {PAYMENT_METHODS.map((m) => {
          const Icon = ICONS[m.key];
          const active = selected === m.key;
          return (
            <label
              key={m.key}
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 ${
                active ? "border-blue-600 bg-blue-50/50 ring-1 ring-blue-600" : "border-zinc-200 hover:border-zinc-300"
              }`}
            >
              <input
                type="radio"
                name="method"
                className="mt-1 h-4 w-4"
                checked={active}
                onChange={() => onSelect(m.key)}
              />
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white"
                style={{ backgroundColor: m.color }}
              >
                <Icon className="h-5 w-5" />
              </span>
              <span>
                <span className="block font-medium text-zinc-900">{m.label}</span>
                <span className="block text-sm text-zinc-500">{m.description}</span>
              </span>
            </label>
          );
        })}
      </div>
      <p className="text-xs text-zinc-500">
        Online payments in this project are simulated. No real money is charged and no card details are stored.
      </p>
      <div className="flex justify-between border-t border-zinc-100 pt-4">
        <Button variant="secondary" onClick={onBack}>
          Back
        </Button>
        <Button onClick={onNext} disabled={!selected}>
          Review order
        </Button>
      </div>
    </div>
  );
}
