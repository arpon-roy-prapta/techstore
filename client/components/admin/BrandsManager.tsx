"use client";

// Admin: brands. Add, rename, or delete a brand that has no products.
import { useState } from "react";
import { Check, Pencil, Trash2, X } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import ConfirmDialog from "@/components/seller/ConfirmDialog";
import { Alert, Button, Spinner } from "@/components/ui";

type Brand = { id: string; name: string; slug: string; productCount: number };

export default function BrandsManager() {
  const { data, error, reload } = useApi<{ brands: Brand[] }>("/admin/brands");
  const [newName, setNewName] = useState("");
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState<Brand | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Runs an API call and shows the result as a notice
  async function run(action: () => Promise<unknown>, success: string) {
    setBusy(true);
    setNotice(null);
    try {
      await action();
      setNotice({ type: "success", text: success });
      reload();
      return true;
    } catch (err) {
      const fieldError = err instanceof ApiError ? Object.values(err.fieldErrors)[0] : undefined;
      setNotice({ type: "error", text: fieldError ?? (err instanceof ApiError ? err.message : "Something went wrong.") });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const name = newName.trim();
    if (await run(() => api("/admin/brands", { method: "POST", body: { name } }), `"${name}" was added.`)) setNewName("");
  }

  async function rename(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    const { id, name } = editing;
    if (await run(() => api(`/admin/brands/${id}`, { method: "PUT", body: { name } }), `Renamed to "${name.trim()}".`)) {
      setEditing(null);
    }
  }

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-5">
      <h2 className="mb-3 text-lg font-semibold text-zinc-900">Brands</h2>

      <form onSubmit={add} className="mb-3 flex gap-2">
        <label className="flex-1">
          <span className="sr-only">New brand name</span>
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            maxLength={60}
            placeholder="New brand, e.g. Acer"
            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
          />
        </label>
        <Button type="submit" loading={busy && !editing && !deleting} disabled={!newName.trim()}>
          Add
        </Button>
      </form>

      {notice && (
        <div className="mb-3">
          <Alert type={notice.type}>{notice.text}</Alert>
        </div>
      )}
      {error && <Alert type="error">{error}</Alert>}
      {!data && !error && <Spinner />}

      <ul className="divide-y divide-zinc-100">
        {data?.brands.map((b) =>
          editing?.id === b.id ? (
            <li key={b.id} className="py-2">
              <form onSubmit={rename} className="flex items-center gap-2">
                <label className="flex-1">
                  <span className="sr-only">Brand name</span>
                  <input
                    autoFocus
                    value={editing.name}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    maxLength={60}
                    className="w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
                  />
                </label>
                <button type="submit" aria-label="Save name" className="rounded-lg p-2 text-green-700 hover:bg-green-50">
                  <Check className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => setEditing(null)} aria-label="Cancel" className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100">
                  <X className="h-4 w-4" />
                </button>
              </form>
            </li>
          ) : (
            <li key={b.id} className="flex items-center gap-2 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-zinc-900">{b.name}</p>
                <p className="text-xs text-zinc-500">
                  {b.productCount} product{b.productCount === 1 ? "" : "s"}
                </p>
              </div>
              <button
                onClick={() => setEditing({ id: b.id, name: b.name })}
                aria-label={`Rename ${b.name}`}
                className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100"
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                onClick={() => setDeleting(b)}
                aria-label={`Delete ${b.name}`}
                className="rounded-lg p-2 text-zinc-500 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ),
        )}
      </ul>

      {deleting && (
        <ConfirmDialog
          title={`Delete "${deleting.name}"?`}
          confirmLabel="Yes, delete"
          loading={busy}
          onConfirm={async () => {
            await run(() => api(`/admin/brands/${deleting.id}`, { method: "DELETE" }), `"${deleting.name}" was deleted.`);
            setDeleting(null);
          }}
          onCancel={() => setDeleting(null)}
        >
          <p>Only brands without products can be deleted.</p>
        </ConfirmDialog>
      )}
    </section>
  );
}
