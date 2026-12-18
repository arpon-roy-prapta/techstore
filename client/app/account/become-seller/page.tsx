"use client";

// "Become a seller" form. Sends the application; an admin then approves it.
import { useState } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import RequireRole from "@/components/RequireRole";
import { useAuth } from "@/context/AuthContext";
import { api, ApiError } from "@/lib/api";
import type { User } from "@/lib/types";
import { Alert, Button, Card, Field, StatusBadge } from "@/components/ui";

function ApplicationForm({ user }: { user: User }) {
  const { refreshUser } = useAuth();
  const [form, setForm] = useState({ storeName: "", phone: user.phone ?? "", address: "", description: "" });
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const profile = user.sellerProfile;

  // Already applied (and not rejected): show the status instead of the form
  if (profile && profile.status !== "REJECTED") {
    return (
      <Card>
        <div className="flex flex-col items-center gap-3 py-6 text-center">
          <CheckCircle2 className="h-12 w-12 text-green-600" />
          <p className="flex items-center gap-2 text-lg font-semibold text-zinc-900">
            {profile.storeName} <StatusBadge status={profile.status} />
          </p>
          <p className="max-w-sm text-sm text-zinc-500">
            {profile.status === "PENDING"
              ? "Thanks! Your application was sent. An admin will review it soon."
              : "Your seller account is active."}
          </p>
          <Link href={profile.status === "APPROVED" ? "/seller" : "/account"} className="text-sm font-medium text-blue-600 hover:underline">
            {profile.status === "APPROVED" ? "Go to the seller dashboard" : "Back to my profile"}
          </Link>
        </div>
      </Card>
    );
  }

  function update(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setFieldErrors({});
    setSubmitting(true);
    try {
      await api("/seller/apply", { method: "POST", body: form });
      await refreshUser(); // shows the "pending" state above
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : null;
      setError(apiErr?.message ?? "Could not send your application.");
      setFieldErrors(apiErr?.fieldErrors ?? {});
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card title="Shop details" description="An admin checks every application before the shop goes live.">
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {profile?.status === "REJECTED" && <Alert type="info">Your previous application was rejected. You can apply again.</Alert>}
        {error && <Alert type="error">{error}</Alert>}
        <Field label="Shop name" name="storeName" placeholder="e.g. Dhaka PC House" value={form.storeName} onChange={update} error={fieldErrors.storeName} />
        <Field label="Business phone" name="phone" type="tel" placeholder="01712345678" value={form.phone} onChange={update} error={fieldErrors.phone} />
        <Field label="Shop address" name="address" placeholder="Shop no, building, road, area, city" value={form.address} onChange={update} error={fieldErrors.address} />
        <div>
          <label htmlFor="description" className="mb-1 block text-sm font-medium text-zinc-700">
            What will you sell? (optional)
          </label>
          <textarea
            id="description"
            name="description"
            rows={3}
            value={form.description}
            onChange={update}
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>
        <Button type="submit" loading={submitting}>
          Submit application
        </Button>
      </form>
    </Card>
  );
}

export default function BecomeSellerPage() {
  return (
    <RequireRole roles={["CUSTOMER"]}>
      {(user) => (
        <div className="mx-auto w-full max-w-2xl space-y-6 px-4 py-8 sm:py-10">
          <div>
            <h1 className="text-2xl font-bold text-zinc-900">Become a seller</h1>
            <p className="text-sm text-zinc-500">List your products on TechStore and manage orders from your own dashboard.</p>
          </div>
          <ApplicationForm user={user} />
        </div>
      )}
    </RequireRole>
  );
}
