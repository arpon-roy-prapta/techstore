"use client";

// Saved delivery addresses: list, add, edit, delete and choose the default.
import { useEffect, useState } from "react";
import { MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import type { Address } from "@/lib/types";
import { Alert, Button, Card, Field, Spinner } from "@/components/ui";

const emptyForm = {
  fullName: "",
  phone: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  postalCode: "",
  isDefault: false,
};
type AddressForm = typeof emptyForm;

export default function AddressBook() {
  const toast = useToast();
  const [addresses, setAddresses] = useState<Address[] | null>(null);
  const [error, setError] = useState("");
  // null = form closed, "new" = adding, otherwise the id being edited
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<AddressForm>(emptyForm);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  async function load() {
    try {
      const data = await api<{ addresses: Address[] }>("/users/me/addresses");
      setAddresses(data.addresses);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load addresses.");
      setAddresses([]);
    }
  }

  useEffect(() => {
    api<{ addresses: Address[] }>("/users/me/addresses")
      .then((data) => setAddresses(data.addresses))
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : "Could not load addresses.");
        setAddresses([]);
      });
  }, []);

  function openNew() {
    setForm(emptyForm);
    setFieldErrors({});
    setEditing("new");
  }

  function openEdit(a: Address) {
    setForm({
      fullName: a.fullName,
      phone: a.phone,
      line1: a.line1,
      line2: a.line2 ?? "",
      city: a.city,
      state: a.state ?? "",
      postalCode: a.postalCode,
      isDefault: a.isDefault,
    });
    setFieldErrors({});
    setEditing(a.id);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFieldErrors({});
    setError("");
    try {
      if (editing === "new") {
        await api("/users/me/addresses", { method: "POST", body: form });
      } else {
        await api(`/users/me/addresses/${editing}`, { method: "PUT", body: form });
      }
      setEditing(null);
      toast.success(editing === "new" ? "Address added" : "Address updated");
      await load();
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : null;
      setError(apiErr?.message ?? "Could not save the address.");
      setFieldErrors(apiErr?.fieldErrors ?? {});
    } finally {
      setSaving(false);
    }
  }

  async function makeDefault(id: string) {
    await api(`/users/me/addresses/${id}/default`, { method: "PATCH" })
      .then(() => toast.success("Default address changed"))
      .catch(() => setError("Could not update."));
    await load();
  }

  async function remove(id: string) {
    if (!confirm("Delete this address?")) return;
    await api(`/users/me/addresses/${id}`, { method: "DELETE" })
      .then(() => toast.success("Address deleted"))
      .catch(() => setError("Could not delete."));
    await load();
  }

  const update = (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [e.target.name]: e.target.value });

  return (
    <Card title="Saved addresses" description="Choose one at checkout. The default is pre-selected.">
      {error && (
        <div className="mb-4">
          <Alert type="error">{error}</Alert>
        </div>
      )}

      {addresses === null ? (
        <Spinner />
      ) : (
        <div className="space-y-3">
          {addresses.length === 0 && editing === null && (
            <p className="text-sm text-zinc-500">You have no saved addresses yet.</p>
          )}

          {addresses.map((a) => (
            <div key={a.id} className="flex flex-col gap-3 rounded-xl border border-zinc-200 p-4 sm:flex-row sm:items-start">
              <MapPin className="hidden h-5 w-5 shrink-0 text-zinc-400 sm:block" />
              <div className="flex-1 text-sm">
                <p className="font-medium text-zinc-900">
                  {a.fullName}{" "}
                  {a.isDefault && (
                    <span className="ml-1 rounded-full bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-700">Default</span>
                  )}
                </p>
                <p className="text-zinc-600">
                  {a.line1}
                  {a.line2 && `, ${a.line2}`}, {a.city} {a.postalCode}
                  {a.state && `, ${a.state}`}
                </p>
                <p className="text-zinc-500">{a.phone}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {!a.isDefault && (
                  <Button variant="ghost" className="px-2 py-1" onClick={() => makeDefault(a.id)}>
                    Set default
                  </Button>
                )}
                <Button variant="ghost" className="px-2 py-1" onClick={() => openEdit(a)} aria-label="Edit address">
                  <Pencil className="h-4 w-4" /> Edit
                </Button>
                <Button variant="ghost" className="px-2 py-1 text-red-600 hover:bg-red-50" onClick={() => remove(a.id)} aria-label="Delete address">
                  <Trash2 className="h-4 w-4" /> Delete
                </Button>
              </div>
            </div>
          ))}

          {editing !== null ? (
            <form onSubmit={save} className="space-y-4 rounded-xl border border-blue-200 bg-blue-50/40 p-4" noValidate>
              <h3 className="font-medium text-zinc-900">{editing === "new" ? "New address" : "Edit address"}</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name" name="fullName" value={form.fullName} onChange={update} error={fieldErrors.fullName} />
                <Field label="Mobile number" name="phone" type="tel" placeholder="01712345678" value={form.phone} onChange={update} error={fieldErrors.phone} />
                <Field className="sm:col-span-2" label="Address line 1" name="line1" placeholder="House, road, area" value={form.line1} onChange={update} error={fieldErrors.line1} />
                <Field className="sm:col-span-2" label="Address line 2 (optional)" name="line2" value={form.line2} onChange={update} error={fieldErrors.line2} />
                <Field label="City" name="city" value={form.city} onChange={update} error={fieldErrors.city} />
                <Field label="Postal code" name="postalCode" inputMode="numeric" placeholder="1205" value={form.postalCode} onChange={update} error={fieldErrors.postalCode} />
                <Field label="Division (optional)" name="state" value={form.state} onChange={update} error={fieldErrors.state} />
              </div>
              <label className="flex items-center gap-2 text-sm text-zinc-700">
                <input
                  type="checkbox"
                  checked={form.isDefault}
                  onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
                  className="h-4 w-4 rounded border-zinc-300"
                />
                Use as my default address
              </label>
              <div className="flex gap-2">
                <Button type="submit" loading={saving}>
                  Save address
                </Button>
                <Button type="button" variant="secondary" onClick={() => setEditing(null)}>
                  Cancel
                </Button>
              </div>
            </form>
          ) : (
            <Button variant="secondary" onClick={openNew}>
              <Plus className="h-4 w-4" /> Add address
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}
