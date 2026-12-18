"use client";

// Step 4: the SIMULATED payment page.
// - Card: name, number (16 digits), expiry (MM/YY), CVV (3 digits)
// - bKash / Nagad: wallet number, "Send OTP", then the 6-digit OTP
// The form checks the format here for quick feedback; the server checks it
// again and the mock gateway decides success or failure.
import { useState } from "react";
import { CreditCard, Lock, ShieldAlert, Smartphone } from "lucide-react";
import { formatPrice } from "@/lib/format";
import type { PaymentMethodKey } from "@/lib/types";
import { Alert, Button, Field } from "@/components/ui";
import { methodInfo } from "./paymentMethods";

export const DEMO_OTP = "123456";

export type PaymentDetails =
  | { card: { name: string; number: string; expiry: string; cvv: string } }
  | { wallet: { phone: string; otp: string } };

type Props = {
  method: PaymentMethodKey;
  amount: number;
  error: string; // from the gateway, e.g. "Your card was declined"
  fieldErrors: Record<string, string>; // from the server, e.g. "card.number"
  onPay: (details: PaymentDetails) => void;
  onCancel: () => void;
};

export default function DemoPayment({ method, amount, error, fieldErrors, onPay, onCancel }: Props) {
  const info = methodInfo(method);

  return (
    <div className="mx-auto max-w-md overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
      {/* The demo label is always visible */}
      <div className="flex items-center gap-2 bg-amber-100 px-4 py-2 text-sm font-semibold text-amber-900">
        <ShieldAlert className="h-4 w-4 shrink-0" />
        Demo payment: no real money is charged
      </div>

      <div className="flex items-center justify-between px-5 py-4 text-white" style={{ backgroundColor: info.color }}>
        <div className="flex items-center gap-2">
          {method === "MOCK_CARD" ? <CreditCard className="h-5 w-5" /> : <Smartphone className="h-5 w-5" />}
          <span className="font-semibold">{info.label} payment</span>
        </div>
        <div className="text-right">
          <p className="text-xs opacity-80">Amount</p>
          <p className="text-lg font-bold">{formatPrice(amount)}</p>
        </div>
      </div>

      <div className="space-y-4 p-5">
        {error && (
          <div role="alert">
            <Alert type="error">
              <strong>Payment failed.</strong> {error} Your cart has been kept, so you can try again.
            </Alert>
          </div>
        )}
        {method === "MOCK_CARD" ? (
          <CardForm fieldErrors={fieldErrors} onPay={onPay} amount={amount} />
        ) : (
          <WalletForm fieldErrors={fieldErrors} onPay={onPay} amount={amount} label={info.label} color={info.color} />
        )}
        <button type="button" onClick={onCancel} className="w-full text-center text-sm text-zinc-500 hover:underline">
          Cancel and go back
        </button>
        <p className="flex items-center justify-center gap-1 text-xs text-zinc-400">
          <Lock className="h-3 w-3" /> Simulated gateway. Card numbers and OTPs are never stored.
        </p>
      </div>
    </div>
  );
}

// "4242424242424242" -> "4242 4242 4242 4242"
const groupDigits = (v: string) =>
  v
    .replace(/\D/g, "")
    .slice(0, 16)
    .replace(/(\d{4})(?=\d)/g, "$1 ");

// "0829" -> "08/29"
const formatExpiry = (v: string) => {
  const digits = v.replace(/\D/g, "").slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
};

function CardForm({
  fieldErrors,
  onPay,
  amount,
}: {
  fieldErrors: Record<string, string>;
  onPay: (d: PaymentDetails) => void;
  amount: number;
}) {
  const [card, setCard] = useState({ name: "", number: "", expiry: "", cvv: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Quick format checks before sending
  function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (card.name.trim().length < 2) next.name = "Enter the name on the card";
    if (card.number.replace(/\s/g, "").length !== 16) next.number = "Card number must be 16 digits";
    const [mm, yy] = card.expiry.split("/").map(Number);
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(card.expiry)) next.expiry = "Use MM/YY, e.g. 08/29";
    else if (new Date(2000 + yy, mm, 1) <= new Date()) next.expiry = "This card has expired";
    if (!/^\d{3}$/.test(card.cvv)) next.cvv = "CVV must be 3 digits";
    setErrors(next);
    if (Object.keys(next).length === 0) onPay({ card: { ...card, number: card.number.replace(/\s/g, "") } });
  }

  const err = (key: string) => errors[key] ?? fieldErrors[`card.${key}`];

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="rounded-lg bg-zinc-50 p-3 text-xs text-zinc-600">
        <p className="font-semibold text-zinc-700">Test cards</p>
        <p>
          <span className="font-mono">4242 4242 4242 4242</span>: payment succeeds
        </p>
        <p>
          <span className="font-mono">4000 0000 0000 0002</span>: card is declined
        </p>
        <p>Use any future expiry date and any 3-digit CVV.</p>
      </div>
      <Field
        label="Name on card"
        autoComplete="off"
        value={card.name}
        onChange={(e) => setCard({ ...card, name: e.target.value })}
        error={err("name")}
      />
      <Field
        label="Card number"
        inputMode="numeric"
        autoComplete="off"
        placeholder="1234 5678 9012 3456"
        value={card.number}
        onChange={(e) => setCard({ ...card, number: groupDigits(e.target.value) })}
        error={err("number")}
      />
      <div className="grid grid-cols-2 gap-4">
        <Field
          label="Expiry (MM/YY)"
          inputMode="numeric"
          autoComplete="off"
          placeholder="08/29"
          value={card.expiry}
          onChange={(e) => setCard({ ...card, expiry: formatExpiry(e.target.value) })}
          error={err("expiry")}
        />
        <Field
          label="CVV"
          inputMode="numeric"
          autoComplete="off"
          type="password"
          placeholder="123"
          value={card.cvv}
          onChange={(e) => setCard({ ...card, cvv: e.target.value.replace(/\D/g, "").slice(0, 3) })}
          error={err("cvv")}
        />
      </div>
      <Button type="submit" className="w-full py-3">
        Pay {formatPrice(amount)}
      </Button>
    </form>
  );
}

function WalletForm({
  fieldErrors,
  onPay,
  amount,
  label,
  color,
}: {
  fieldErrors: Record<string, string>;
  onPay: (d: PaymentDetails) => void;
  amount: number;
  label: string;
  color: string;
}) {
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function sendOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!/^(\+?88)?01[3-9]\d{8}$/.test(phone.trim())) {
      setErrors({ phone: `Enter your ${label} number, e.g. 01712345678` });
      return;
    }
    setErrors({});
    setOtpSent(true); // nothing is really sent: the demo OTP is shown below
  }

  function confirm(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\d{6}$/.test(otp)) {
      setErrors({ otp: "Enter the 6-digit OTP" });
      return;
    }
    setErrors({});
    onPay({ wallet: { phone: phone.trim(), otp } });
  }

  if (!otpSent) {
    return (
      <form onSubmit={sendOtp} className="space-y-4" noValidate>
        <Field
          label={`${label} account number`}
          type="tel"
          inputMode="numeric"
          placeholder="01712345678"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          error={errors.phone ?? fieldErrors["wallet.phone"]}
        />
        <Button type="submit" className="w-full py-3 hover:opacity-90" style={{ backgroundColor: color }}>
          Send OTP
        </Button>
      </form>
    );
  }

  return (
    <form onSubmit={confirm} className="space-y-4" noValidate>
      <p className="text-sm text-zinc-600">
        We sent a 6-digit code to <span className="font-semibold">{phone}</span>.{" "}
        <button type="button" className="text-blue-600 hover:underline" onClick={() => setOtpSent(false)}>
          Change number
        </button>
      </p>
      <p className="rounded-lg border border-dashed border-amber-400 bg-amber-50 p-3 text-center text-sm text-amber-900">
        Demo OTP: <span className="font-mono text-lg font-bold tracking-widest">{DEMO_OTP}</span>
        <span className="block text-xs">Any other code makes the payment fail.</span>
      </p>
      <Field
        label="OTP"
        inputMode="numeric"
        autoComplete="one-time-code"
        placeholder="6 digits"
        value={otp}
        onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
        error={errors.otp ?? fieldErrors["wallet.otp"]}
      />
      <Button type="submit" className="w-full py-3 hover:opacity-90" style={{ backgroundColor: color }}>
        Confirm payment of {formatPrice(amount)}
      </Button>
    </form>
  );
}
