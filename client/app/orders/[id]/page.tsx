"use client";

// One of the customer's orders: tracking timeline, items, payment,
// "Get help" (chat with support about this order), and a "Cancel order"
// button while the order has not been shipped.
import { Suspense, useState } from "react";
import { useRouter } from "next/navigation";
import { Headset, XCircle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { messagesHref } from "@/lib/chat";
import RequireRole from "@/components/RequireRole";
import OrderPage from "@/components/orders/OrderPage";
import ConfirmDialog from "@/components/seller/ConfirmDialog";
import { api, ApiError } from "@/lib/api";
import type { OrderDetail } from "@/lib/types";
import { Alert, Button, Spinner } from "@/components/ui";

export default function CustomerOrderPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8">
      <Suspense fallback={<Spinner />}>
        <RequireRole roles={["CUSTOMER", "SELLER"]}>
          {() => (
            <OrderPage
              apiBase="/orders"
              view="customer"
              backHref="/orders"
              backLabel="My orders"
              renderActions={(order, onUpdated) => (
                <div className="space-y-4">
                  <HelpBox order={order} />
                  <CancelBox order={order} onUpdated={onUpdated} />
                </div>
              )}
            />
          )}
        </RequireRole>
      </Suspense>
    </div>
  );
}

// "Get help": opens (or reopens) a support chat with this order attached
function HelpBox({ order }: { order: OrderDetail }) {
  const { user } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function getHelp() {
    if (!user) return;
    setBusy(true);
    setError("");
    try {
      const { conversationId } = await api<{ conversationId: string }>(`/chat/order/${order.id}`, { method: "POST" });
      router.push(`${messagesHref(user.role)}?c=${conversationId}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not open the chat.");
      setBusy(false);
    }
  }

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-5 sm:flex-row sm:items-center">
      <p className="flex-1 text-sm text-zinc-600">
        A question about this order? Chat with TechStore support; the order is attached for them.
      </p>
      <Button variant="secondary" onClick={getHelp} loading={busy}>
        <Headset className="h-4 w-4" /> Get help
      </Button>
      {error && <Alert type="error">{error}</Alert>}
    </section>
  );
}

function CancelBox({ order, onUpdated }: { order: OrderDetail; onUpdated: (o: OrderDetail) => void }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <Alert type="success">
        Your order was cancelled.{" "}
        {order.payment?.status === "REFUNDED" ? "Your payment has been refunded (demo)." : ""}
      </Alert>
    );
  }
  if (!order.canCancel) return null;

  async function cancel() {
    setBusy(true);
    setError("");
    try {
      const { order: updated } = await api<{ order: OrderDetail }>(`/orders/${order.id}/cancel`, {
        method: "POST",
        body: { reason },
      });
      setDone(true);
      onUpdated(updated);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not cancel the order.");
    } finally {
      setBusy(false);
      setOpen(false);
    }
  }

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-5 sm:flex-row sm:items-center">
      <p className="flex-1 text-sm text-zinc-600">
        Changed your mind? You can cancel this order until it is shipped.
      </p>
      <Button variant="secondary" className="text-red-600 hover:bg-red-50" onClick={() => setOpen(true)}>
        <XCircle className="h-4 w-4" /> Cancel order
      </Button>
      {error && <Alert type="error">{error}</Alert>}

      {open && (
        <ConfirmDialog
          title="Cancel this order?"
          confirmLabel="Yes, cancel order"
          loading={busy}
          onConfirm={cancel}
          onCancel={() => setOpen(false)}
        >
          <p>
            Order {order.orderNumber} will be cancelled.
            {order.payment?.status === "PAID" && " The amount you paid will be refunded (demo)."}
          </p>
          <label className="mt-3 block text-sm">
            <span className="mb-1 block font-medium text-zinc-700">Reason (optional)</span>
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={300}
              placeholder="e.g. Ordered the wrong colour"
              className="w-full rounded-lg border border-zinc-300 px-3 py-2"
            />
          </label>
        </ConfirmDialog>
      )}
    </section>
  );
}
