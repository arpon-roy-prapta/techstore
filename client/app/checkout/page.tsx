"use client";

// Checkout: Address -> Payment method -> Review -> Pay -> Confirmation.
//
// The steps live in this one page (state, not separate URLs), so the choices
// made in earlier steps are simply kept in React state.
// Nothing is saved until the payment succeeds: only then does the server
// create the orders, reduce stock and empty the cart.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, ShieldAlert } from "lucide-react";
import RequireRole from "@/components/RequireRole";
import { useAuth } from "@/context/AuthContext";
import { api, ApiError } from "@/lib/api";
import type { Address, Cart, PaymentMethodKey } from "@/lib/types";
import { Alert, Spinner } from "@/components/ui";
import CheckoutSteps from "@/components/checkout/CheckoutSteps";
import AddressStep from "@/components/checkout/AddressStep";
import MethodStep from "@/components/checkout/MethodStep";
import ReviewStep from "@/components/checkout/ReviewStep";
import DemoPayment, { type PaymentDetails } from "@/components/checkout/DemoPayment";
import { methodInfo } from "@/components/checkout/paymentMethods";

const PROCESSING_MS = 2000; // the "processing payment" screen shows for at least 2 seconds
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export default function CheckoutPage() {
  return (
    <RequireRole roles={["CUSTOMER", "SELLER"]}>
      {() => <Checkout />}
    </RequireRole>
  );
}

function Checkout() {
  const router = useRouter();
  const { setCartCount } = useAuth();

  const [cart, setCart] = useState<Cart | null>(null);
  const [addresses, setAddresses] = useState<Address[] | null>(null);
  const [loadError, setLoadError] = useState("");

  const [step, setStep] = useState(0); // 0 address, 1 method, 2 review, 3 pay
  const [addressId, setAddressId] = useState<string | null>(null);
  const [method, setMethod] = useState<PaymentMethodKey | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Each new step starts at the top of the page
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step]);

  // Load the cart and the saved addresses once
  useEffect(() => {
    Promise.all([api<Cart>("/cart"), api<{ addresses: Address[] }>("/users/me/addresses")])
      .then(([cartData, addressData]) => {
        setCart(cartData);
        setAddresses(addressData.addresses);
        // Pre-select the default address
        const preferred = addressData.addresses.find((a) => a.isDefault) ?? addressData.addresses[0];
        setAddressId(preferred?.id ?? null);
      })
      .catch((err) => setLoadError(err instanceof ApiError ? err.message : "Could not load checkout."));
  }, []);

  // Sends the order (and, for online methods, the payment) to the server
  async function placeOrder(details?: PaymentDetails) {
    if (!method || !addressId) return;
    setProcessing(true);
    setError("");
    setFieldErrors({});

    // Wait for BOTH the server answer and the 2-second processing screen
    const [result] = await Promise.all([
      api<{ checkoutId: string }>("/checkout/pay", { method: "POST", body: { addressId, method, ...details } }).then(
        (data) => ({ ok: true as const, data }),
        (err: unknown) => ({ ok: false as const, err }),
      ),
      wait(PROCESSING_MS),
    ]);

    if (result.ok) {
      setCartCount(0); // the server emptied the cart
      router.replace(`/checkout/success/${result.data.checkoutId}`);
      return; // keep the processing screen until the next page shows
    }

    // Failed: the cart is untouched, show why and let the user try again
    const apiErr = result.err instanceof ApiError ? result.err : null;
    setError(apiErr?.message ?? "Something went wrong. You were not charged. Please try again.");
    setFieldErrors(apiErr?.fieldErrors ?? {});
    setProcessing(false);
    // A stock problem is shown on the review step, where the items are listed
    if (apiErr?.status === 409) {
      setStep(2);
      api<Cart>("/cart").then(setCart).catch(() => undefined);
    }
  }

  if (loadError) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10">
        <Alert type="error">{loadError}</Alert>
      </div>
    );
  }
  if (!cart || !addresses) {
    return (
      <div className="flex flex-1 items-center justify-center py-24">
        <Spinner />
      </div>
    );
  }
  if (cart.items.length === 0) {
    return (
      <div className="mx-auto w-full max-w-md px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-zinc-900">Your cart is empty</h1>
        <p className="mt-2 text-zinc-500">Add something to your cart before checking out.</p>
        <Link href="/products" className="mt-4 inline-block font-medium text-blue-600 hover:underline">
          Browse products
        </Link>
      </div>
    );
  }

  const address = addresses.find((a) => a.id === addressId) ?? null;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8">
      <title>Checkout | TechStore</title>
      <h1 className="mb-6 text-2xl font-bold text-zinc-900">Checkout</h1>
      <div className="mb-6">
        <CheckoutSteps current={step} />
      </div>

      {processing && <ProcessingScreen online={!!method && methodInfo(method).online} />}

      {step === 3 && method ? (
        <DemoPayment
          method={method}
          amount={cart.summary.total}
          error={error}
          fieldErrors={fieldErrors}
          onPay={placeOrder}
          onCancel={() => {
            setError("");
            setStep(2);
          }}
        />
      ) : (
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6">
          {step === 0 && (
            <AddressStep
              addresses={addresses}
              selectedId={addressId}
              onSelect={setAddressId}
              onAdded={(a) => {
                setAddresses([...addresses, a]);
                setAddressId(a.id);
              }}
              onNext={() => setStep(1)}
            />
          )}
          {step === 1 && (
            <MethodStep selected={method} onSelect={setMethod} onBack={() => setStep(0)} onNext={() => setStep(2)} />
          )}
          {step === 2 && address && method && (
            <ReviewStep
              cart={cart}
              address={address}
              method={method}
              error={error}
              onEdit={setStep}
              onBack={() => setStep(1)}
              onConfirm={() => {
                setError("");
                if (methodInfo(method).online) setStep(3);
                else placeOrder(); // cash on delivery: no payment page
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}

// Full-screen "please wait" shown while the payment is processed
function ProcessingScreen({ online }: { online: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/90 backdrop-blur-sm" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-4 px-6 text-center">
        <Loader2 className="h-12 w-12 animate-spin text-blue-600" />
        <p className="text-lg font-semibold text-zinc-900">{online ? "Processing payment…" : "Placing your order…"}</p>
        <p className="text-sm text-zinc-500">Please don&apos;t close or refresh this page.</p>
        {online && (
          <p className="flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
            <ShieldAlert className="h-3.5 w-3.5" /> Demo payment: no real money is charged
          </p>
        )}
      </div>
    </div>
  );
}
