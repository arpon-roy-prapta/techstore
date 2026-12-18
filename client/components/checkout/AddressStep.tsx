"use client";

// Step 1: pick one of the saved addresses, or add a new one right here.
import { useState } from "react";
import { MapPin, Plus } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import type { Address } from "@/lib/types";
import { Alert, Button, Field } from "@/components/ui";

const emptyForm = { fullName: "", phone: "", line1: "", line2: "", city: "", state: "", postalCode: "" };

type Props = {
  addresses: Address[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onAdded: (address: Address) => void;
  onNext: () => void;
};

export default function AddressStep({ addresses, selectedId, onSelect, onAdded, onNext }: Props) {
  const [adding, setAdding] = useState(addresses.length === 0);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const update = (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [e.target.name]: e.target.value });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setError("");
    try {
      const { address } = await api<{ address: Address }>("/users/me/addresses", {
        method: "POST",
        body: { ...form, isDefault: addresses.length === 0 },
      });
      onAdded(address); // adds it to the list and selects it
      setAdding(false);
      setForm(emptyForm);
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : null;
      setError(apiErr?.message ?? "Could not save the address.");
      setErrors(apiErr?.fieldErrors ?? {});
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-zinc-900">Where should we deliver?</h2>

      {addresses.length > 0 && (
        <div className="space-y-3" role="radiogroup" aria-label="Delivery address">
          {addresses.map((a) => (
            <label
              key={a.id}
              className={`flex cursor-pointer gap-3 rounded-xl border p-4 text-sm ${
                selectedId === a.id ? "border-blue-600 bg-blue-50/50 ring-1 ring-blue-600" : "border-zinc-200 hover:border-zinc-300"
              }`}
            >
              <input
                type="radio"
                name="address"
                className="mt-1 h-4 w-4"
                checked={selectedId === a.id}
                onChange={() => onSelect(a.id)}
              />
              <MapPin className="mt-0.5 hidden h-4 w-4 shrink-0 text-zinc-400 sm:block" />
              <span>
                <span className="font-medium text-zinc-900">
                  {a.fullName}
                  {a.isDefault && (
                    <span className="ml-2 rounded-full bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-700">Default</span>
                  )}
                </span>
                <span className="block text-zinc-600">
                  {a.line1}
                  {a.line2 && `, ${a.line2}`}, {a.city} {a.postalCode}
                  {a.state && `, ${a.state}`}
                </span>
                <span className="block text-zinc-500">{a.phone}</span>
              </span>
            </label>
          ))}
        </div>
      )}

      {adding ? (
        <form onSubmit={save} className="space-y-4 rounded-xl border border-blue-200 bg-blue-50/40 p-4" noValidate>
          <h3 className="font-medium text-zinc-900">New address</h3>
          {error && <Alert type="error">{error}</Alert>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" name="fullName" value={form.fullName} onChange={update} error={errors.fullName} />
            <Field label="Mobile number" name="phone" type="tel" placeholder="01712345678" value={form.phone} onChange={update} error={errors.phone} />
            <Field className="sm:col-span-2" label="Address line 1" name="line1" placeholder="House, road, area" value={form.line1} onChange={update} error={errors.line1} />
            <Field className="sm:col-span-2" label="Address line 2 (optional)" name="line2" value={form.line2} onChange={update} error={errors.line2} />
            <Field label="City" name="city" value={form.city} onChange={update} error={errors.city} />
            <Field label="Postal code" name="postalCode" inputMode="numeric" placeholder="1205" value={form.postalCode} onChange={update} error={errors.postalCode} />
            <Field label="Division (optional)" name="state" value={form.state} onChange={update} error={errors.state} />
          </div>
          <div className="flex gap-2">
            <Button type="submit" loading={saving}>
              Save and use this address
            </Button>
            {addresses.length > 0 && (
              <Button type="button" variant="secondary" onClick={() => setAdding(false)}>
                Cancel
              </Button>
            )}
          </div>
        </form>
      ) : (
        <Button variant="secondary" onClick={() => setAdding(true)}>
          <Plus className="h-4 w-4" /> Add a new address
        </Button>
      )}

      <div className="flex justify-end border-t border-zinc-100 pt-4">
        <Button onClick={onNext} disabled={!selectedId || adding}>
          Continue to payment
        </Button>
      </div>
    </div>
  );
}
