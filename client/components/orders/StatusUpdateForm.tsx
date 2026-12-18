"use client";

// For sellers and admins: move an order to its next status, with an
// optional note (e.g. "Sent with Pathao, tracking 12345").
// Only the statuses the server allows next are offered.
import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { OrderDetail, OrderStatus } from "@/lib/types";
import { Alert, Button } from "@/components/ui";
import ConfirmDialog from "@/components/seller/ConfirmDialog";
import { STATUS_LABEL } from "./orderStatus";

type Props = {
  order: OrderDetail;
  apiPath: string; // e.g. "/seller/orders/abc123"
  onUpdated: (order: OrderDetail) => void;
};

const NOTE_HINTS: Partial<Record<OrderStatus, string>> = {
  CONFIRMED: "e.g. Confirmed by phone with the customer",
  PACKED: "e.g. Packed with original box and warranty card",
  SHIPPED: "e.g. Sent with Pathao, tracking no. PA123456",
  DELIVERED: "e.g. Delivered and cash collected",
  CANCELLED: "Why is it cancelled? The customer will see this.",
};

export default function StatusUpdateForm({ order, apiPath, onUpdated }: Props) {
  const [status, setStatus] = useState<OrderStatus | "">(order.nextStatuses[0] ?? "");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");

  if (order.nextStatuses.length === 0) {
    return (
      <p className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4 text-sm text-zinc-600">
        This order is {STATUS_LABEL[order.status].toLowerCase()}. Its status can no longer change.
      </p>
    );
  }

  async function save() {
    if (!status) return;
    setSaving(true);
    setError("");
    try {
      const { order: updated } = await api<{ order: OrderDetail }>(`${apiPath}/status`, {
        method: "PATCH",
        body: { status, note },
      });
      setSaved(`Order marked as ${STATUS_LABEL[status].toLowerCase()}.`);
      setNote("");
      setStatus(updated.nextStatuses[0] ?? "");
      onUpdated(updated);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not update the order.");
    } finally {
      setSaving(false);
      setConfirming(false);
    }
  }

  return (
    <section className="rounded-2xl border border-blue-200 bg-blue-50/40 p-5">
      <h2 className="font-semibold text-zinc-900">Update status</h2>
      <form
        className="mt-3 grid gap-3 sm:grid-cols-[200px_1fr_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          setSaved("");
          // Cancelling can't be undone, so ask first
          if (status === "CANCELLED") setConfirming(true);
          else save();
        }}
      >
        <label className="text-sm">
          <span className="mb-1 block font-medium text-zinc-700">New status</span>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as OrderStatus)}
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2"
          >
            {order.nextStatuses.map((s) => (
              <option key={s} value={s}>
                {s === "CANCELLED" ? "Cancel order" : STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-medium text-zinc-700">Note (optional)</span>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={300}
            placeholder={status ? NOTE_HINTS[status] : ""}
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2"
          />
        </label>
        <Button type="submit" loading={saving && !confirming} className={status === "CANCELLED" ? "bg-red-600 hover:bg-red-700" : ""}>
          {status === "CANCELLED" ? "Cancel order" : "Save"}
        </Button>
      </form>
      <p className="mt-2 text-xs text-zinc-500">The customer sees every status change and its note on their order page.</p>
      {saved && (
        <div className="mt-3" role="status">
          <Alert type="success">{saved}</Alert>
        </div>
      )}
      {error && (
        <div className="mt-3" role="alert">
          <Alert type="error">{error}</Alert>
        </div>
      )}

      {confirming && (
        <ConfirmDialog
          title="Cancel this order?"
          confirmLabel="Cancel order"
          loading={saving}
          onConfirm={save}
          onCancel={() => setConfirming(false)}
        >
          The items go back into stock and an online payment is refunded (demo). This can&apos;t be undone.
        </ConfirmDialog>
      )}
    </section>
  );
}
