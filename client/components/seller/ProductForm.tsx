"use client";

// Add / edit product form, used by /seller/products/new and /seller/products/:id/edit.
//
// Sections: basic info, specifications (the fields change with the category),
// PC compatibility (only for PC parts), variants and images.
// The API checks everything again; its field errors (e.g. "variants.0.sku")
// are shown next to the matching input.
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import type { FormField, SellerFormOptions, SellerProduct } from "@/lib/types";
import ImageManager, { type ProductImage } from "./ImageManager";
import VariantsEditor, { emptyVariant, type VariantRow } from "./VariantsEditor";
import { Alert, Button, Field } from "@/components/ui";

type FormState = {
  title: string;
  model: string;
  description: string;
  categoryId: string;
  brandId: string;
  warrantyMonths: string;
  isActive: boolean;
  specs: Record<string, string>; // every value kept as text while editing ("true"/"false" for yes/no)
  pc: Record<string, string | string[]>;
  variants: VariantRow[];
  images: ProductImage[];
};

// Turns a product from the API into form values (all text)
function toFormState(product?: SellerProduct): FormState {
  if (!product) {
    return {
      title: "",
      model: "",
      description: "",
      categoryId: "",
      brandId: "",
      warrantyMonths: "12",
      isActive: true,
      specs: {},
      pc: {},
      variants: [emptyVariant()],
      images: [],
    };
  }
  const text = (v: unknown) => (v === null || v === undefined ? "" : String(v));
  return {
    title: product.title,
    model: product.model,
    description: product.description,
    categoryId: product.categoryId,
    brandId: product.brandId,
    warrantyMonths: String(product.warrantyMonths),
    isActive: product.isActive,
    specs: Object.fromEntries(Object.entries(product.specs).map(([k, v]) => [k, text(v)])),
    pc: Object.fromEntries(Object.entries(product.pc).map(([k, v]) => [k, Array.isArray(v) ? v : text(v)])),
    variants: product.variants.map((v) => ({
      key: v.id,
      id: v.id,
      color: v.color ?? "",
      storage: v.storage ?? "",
      sku: v.sku,
      price: String(v.price),
      discountPrice: v.discountPrice != null ? String(v.discountPrice) : "",
      stock: String(v.stock),
    })),
    images: product.images,
  };
}

type Props = { options: SellerFormOptions; product?: SellerProduct };

export default function ProductForm({ options, product }: Props) {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(() => toFormState(product));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const category = options.categories.find((c) => c.id === form.categoryId);
  // Change one part of the form and hide its old error messages
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((errs) => Object.fromEntries(Object.entries(errs).filter(([name]) => name.split(".")[0] !== key)));
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setMessage(null);

    // Send only the spec / PC fields of the chosen category; yes/no become true/false
    const specs = Object.fromEntries(
      (category?.specFields ?? []).map((f) => {
        const value = form.specs[f.key] ?? "";
        return [f.key, f.type === "boolean" && value !== "" ? value === "true" : value];
      }),
    );
    const pc = Object.fromEntries((category?.pcFields ?? []).map((f) => [f.key, form.pc[f.key] ?? (f.type === "multiselect" ? [] : "")]));

    const body = {
      title: form.title,
      model: form.model,
      description: form.description,
      categoryId: form.categoryId,
      brandId: form.brandId,
      warrantyMonths: form.warrantyMonths,
      isActive: form.isActive,
      specs,
      pc,
      variants: form.variants.map((v) => ({
        id: v.id,
        color: v.color,
        storage: v.storage,
        sku: v.sku,
        price: v.price,
        discountPrice: v.discountPrice,
        stock: v.stock,
      })),
      images: form.images,
    };

    try {
      if (product) {
        await api(`/seller/products/${product.id}`, { method: "PUT", body });
        // Reload, so new variants get their ids (saving again then updates them instead of adding copies)
        const fresh = await api<{ product: SellerProduct }>(`/seller/products/${product.id}`);
        setForm(toFormState(fresh.product));
        setMessage({ type: "success", text: "Changes saved." });
      } else {
        await api("/seller/products", { method: "POST", body });
        router.push("/seller/products");
        return;
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fieldErrors);
        setMessage({ type: "error", text: err.message });
      } else {
        setMessage({ type: "error", text: "Could not save the product." });
      }
    } finally {
      setSaving(false);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-6 pb-24">
      {message && <Alert type={message.type}>{message.text}</Alert>}

      {/* 1. Basic info */}
      <Section title="Basic information">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Product title"
            name="title"
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            error={errors.title}
            placeholder="e.g. ASUS ROG Strix G16 Gaming Laptop"
            className="sm:col-span-2"
          />
          <Select
            label="Brand"
            id="brandId"
            value={form.brandId}
            onChange={(v) => set("brandId", v)}
            error={errors.brandId}
            options={options.brands.map((b) => ({ value: b.id, label: b.name }))}
          />
          <Field
            label="Model"
            name="model"
            value={form.model}
            onChange={(e) => set("model", e.target.value)}
            error={errors.model}
            placeholder="e.g. G614JV"
          />
          <Select
            label="Category"
            id="categoryId"
            value={form.categoryId}
            onChange={(v) => set("categoryId", v)}
            error={errors.categoryId}
            options={options.categories.map((c) => ({ value: c.id, label: c.label }))}
          />
          <Field
            label="Warranty (months)"
            name="warrantyMonths"
            type="number"
            min={0}
            value={form.warrantyMonths}
            onChange={(e) => set("warrantyMonths", e.target.value)}
            error={errors.warrantyMonths}
            hint="0 = no warranty"
          />
          <div className="sm:col-span-2">
            <label htmlFor="description" className="mb-1 block text-sm font-medium text-zinc-700">
              Description
            </label>
            <textarea
              id="description"
              rows={5}
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              aria-invalid={!!errors.description}
              className={`w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 ${
                errors.description ? "border-red-400 focus:ring-red-200" : "border-zinc-300 focus:border-blue-500 focus:ring-blue-100"
              }`}
            />
            {errors.description && <p className="mt-1 text-xs text-red-600">{errors.description}</p>}
          </div>
          <label className="flex items-center gap-2 text-sm text-zinc-700 sm:col-span-2">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => set("isActive", e.target.checked)}
              className="h-4 w-4 accent-blue-600"
            />
            Visible in the shop (untick to hide the product without deleting it)
          </label>
        </div>
      </Section>

      {/* 2. Specifications */}
      <Section title="Specifications" description="These fields depend on the category.">
        {!category ? (
          <p className="text-sm text-zinc-500">Choose a category first.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {category.specFields.map((field) => (
              <DynamicField
                key={field.key}
                field={field}
                id={`spec-${field.key}`}
                value={form.specs[field.key] ?? ""}
                error={errors[`specs.${field.key}`]}
                onChange={(v) => set("specs", { ...form.specs, [field.key]: v as string })}
              />
            ))}
          </div>
        )}
      </Section>

      {/* 3. PC Builder fields (only for PC parts) */}
      {category && category.pcFields.length > 0 && (
        <Section
          title="PC Builder compatibility"
          description="Required for PC parts. The Smart PC Builder uses these to check which parts fit together."
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {category.pcFields.map((field) => (
              <DynamicField
                key={field.key}
                field={field}
                id={`pc-${field.key}`}
                value={form.pc[field.key] ?? (field.type === "multiselect" ? [] : "")}
                error={errors[`pc.${field.key}`]}
                onChange={(v) => set("pc", { ...form.pc, [field.key]: v })}
              />
            ))}
          </div>
        </Section>
      )}

      {/* 4. Variants */}
      <Section title="Variants, prices and stock" description="Each color / storage option has its own SKU, price and stock.">
        <VariantsEditor variants={form.variants} onChange={(v) => set("variants", v)} errors={errors} />
      </Section>

      {/* 5. Images */}
      <Section title="Images">
        <ImageManager images={form.images} onChange={(imgs) => set("images", imgs)} error={errors.images ?? errors["images.0.url"]} />
      </Section>

      {/* Save bar, always visible at the bottom */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-end gap-2 px-4 py-3">
          {Object.keys(errors).length > 0 && (
            <p className="mr-auto text-sm text-red-600">Please fix the highlighted fields.</p>
          )}
          <Link href="/seller/products" className="rounded-lg px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100">
            Cancel
          </Link>
          <Button type="submit" loading={saving}>
            {product ? "Save changes" : "Add product"}
          </Button>
        </div>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------------
// Small building blocks
// ---------------------------------------------------------------------

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-5">
      <h2 className="font-semibold text-zinc-900">{title}</h2>
      {description && <p className="text-sm text-zinc-500">{description}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

type SelectProps = {
  label: string;
  id: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  error?: string;
  placeholder?: string;
};

function Select({ label, id, value, onChange, options, error, placeholder = "Choose…" }: SelectProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-zinc-700">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        className={`w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none focus:ring-2 ${
          error ? "border-red-400 focus:ring-red-200" : "border-zinc-300 focus:border-blue-500 focus:ring-blue-100"
        }`}
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

// One spec or PC field, drawn according to its type
type DynamicFieldProps = {
  field: FormField;
  id: string;
  value: string | string[];
  error?: string;
  onChange: (value: string | string[]) => void;
};

function DynamicField({ field, id, value, error, onChange }: DynamicFieldProps) {
  const label = `${field.label}${field.unit ? ` (${field.unit})` : ""}${field.required ? " *" : ""}`;

  if (field.type === "boolean") {
    return (
      <Select
        label={label}
        id={id}
        value={value as string}
        onChange={onChange}
        error={error}
        placeholder="Not specified"
        options={[
          { value: "true", label: "Yes" },
          { value: "false", label: "No" },
        ]}
      />
    );
  }

  if (field.type === "select") {
    return (
      <Select
        label={label}
        id={id}
        value={value as string}
        onChange={onChange}
        error={error}
        options={(field.options ?? []).map((o) => ({ value: o, label: o }))}
      />
    );
  }

  if (field.type === "multiselect") {
    const selected = Array.isArray(value) ? value : [];
    return (
      <fieldset>
        <legend className="mb-1 text-sm font-medium text-zinc-700">{label}</legend>
        <div className="flex flex-wrap gap-3">
          {(field.options ?? []).map((o) => (
            <label key={o} className="flex items-center gap-1.5 text-sm text-zinc-700">
              <input
                type="checkbox"
                checked={selected.includes(o)}
                onChange={(e) => onChange(e.target.checked ? [...selected, o] : selected.filter((s) => s !== o))}
                className="h-4 w-4 accent-blue-600"
              />
              {o}
            </label>
          ))}
        </div>
        {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
      </fieldset>
    );
  }

  return (
    <Field
      label={label}
      id={id}
      type={field.type === "number" ? "number" : "text"}
      min={field.type === "number" ? 0 : undefined}
      step="any"
      value={value as string}
      onChange={(e) => onChange(e.target.value)}
      error={error}
    />
  );
}
