"use client";

// Admin: categories (top-level + subcategories). Add, rename, move under
// another parent, or delete an empty category.
import { useState } from "react";
import { ChevronRight, Pencil, Plus, Trash2 } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import ConfirmDialog from "@/components/seller/ConfirmDialog";
import { Alert, Button, Field, Spinner } from "@/components/ui";

type Cat = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  parentId: string | null;
  productCount: number;
  childCount: number;
};
type TopCat = Cat & { children: Cat[] };

type FormState = { id?: string; name: string; parentId: string; description: string };
const EMPTY: FormState = { name: "", parentId: "", description: "" };

export default function CategoriesManager() {
  const { data, error, reload } = useApi<{ categories: TopCat[] }>("/admin/categories");
  const [form, setForm] = useState<FormState | null>(null); // null = form closed
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [deleting, setDeleting] = useState<Cat | null>(null);

  function open(next: FormState) {
    setForm(next);
    setFieldErrors({});
    setNotice(null);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setFieldErrors({});
    try {
      const body = { name: form.name, parentId: form.parentId, description: form.description };
      if (form.id) await api(`/admin/categories/${form.id}`, { method: "PUT", body });
      else await api("/admin/categories", { method: "POST", body });
      setNotice({ type: "success", text: form.id ? `"${form.name}" was updated.` : `"${form.name}" was added.` });
      setForm(null);
      reload();
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length) setFieldErrors(err.fieldErrors);
      else setNotice({ type: "error", text: err instanceof ApiError ? err.message : "Could not save the category." });
    } finally {
      setSaving(false);
    }
  }

  async function remove(cat: Cat) {
    setSaving(true);
    try {
      await api(`/admin/categories/${cat.id}`, { method: "DELETE" });
      setNotice({ type: "success", text: `"${cat.name}" was deleted.` });
      reload();
    } catch (err) {
      setNotice({ type: "error", text: err instanceof ApiError ? err.message : "Could not delete the category." });
    } finally {
      setSaving(false);
      setDeleting(null);
    }
  }

  // One row of the tree
  const row = (c: Cat, sub: boolean) => (
    <li key={c.id} className={`flex items-center gap-2 py-2.5 ${sub ? "pl-7" : ""}`}>
      {sub && <ChevronRight className="h-4 w-4 shrink-0 text-zinc-300" />}
      <div className="min-w-0 flex-1">
        <p className={`truncate text-sm ${sub ? "text-zinc-800" : "font-semibold text-zinc-900"}`}>{c.name}</p>
        <p className="text-xs text-zinc-500">
          {c.productCount} product{c.productCount === 1 ? "" : "s"}
          {!sub && ` · ${c.childCount} subcategor${c.childCount === 1 ? "y" : "ies"}`}
        </p>
      </div>
      <button
        onClick={() => open({ id: c.id, name: c.name, parentId: c.parentId ?? "", description: c.description ?? "" })}
        aria-label={`Edit ${c.name}`}
        className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100"
      >
        <Pencil className="h-4 w-4" />
      </button>
      <button
        onClick={() => setDeleting(c)}
        aria-label={`Delete ${c.name}`}
        className="rounded-lg p-2 text-zinc-500 hover:bg-red-50 hover:text-red-600"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </li>
  );

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-zinc-900">Categories</h2>
        <Button variant="secondary" onClick={() => open(EMPTY)}>
          <Plus className="h-4 w-4" /> Add category
        </Button>
      </div>

      {notice && (
        <div className="mb-3">
          <Alert type={notice.type}>{notice.text}</Alert>
        </div>
      )}

      {form && (
        <form onSubmit={save} className="mb-4 space-y-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
          <p className="font-medium text-zinc-900">{form.id ? "Edit category" : "New category"}</p>
          <Field
            label="Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            error={fieldErrors.name}
            maxLength={60}
          />
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-zinc-700">Parent</span>
            <select
              value={form.parentId}
              onChange={(e) => setForm({ ...form, parentId: e.target.value })}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2"
            >
              <option value="">None (top-level category)</option>
              {data?.categories
                .filter((c) => c.id !== form.id)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
          </label>
          <Field
            label="Description (optional)"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            error={fieldErrors.description}
            maxLength={300}
          />
          <div className="flex gap-2">
            <Button type="submit" loading={saving}>
              {form.id ? "Save changes" : "Add category"}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setForm(null)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      {error && <Alert type="error">{error}</Alert>}
      {!data && !error && <Spinner />}
      <ul className="divide-y divide-zinc-100">
        {data?.categories.map((c) => [row(c, false), ...c.children.map((s) => row(s, true))])}
      </ul>

      {deleting && (
        <ConfirmDialog
          title={`Delete "${deleting.name}"?`}
          confirmLabel="Yes, delete"
          loading={saving}
          onConfirm={() => remove(deleting)}
          onCancel={() => setDeleting(null)}
        >
          <p>Only empty categories can be deleted (no products and no subcategories).</p>
        </ConfirmDialog>
      )}
    </section>
  );
}
