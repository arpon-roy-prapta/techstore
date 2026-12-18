"use client";

import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import type { User } from "@/lib/types";
import { Alert, Button, Card, Field } from "@/components/ui";

// Edit name and phone. Email can't be changed here.
export default function ProfileForm({ user }: { user: User }) {
  const { refreshUser } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone ?? "");
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setFieldErrors({});
    setSaving(true);
    try {
      await api("/users/me", { method: "PATCH", body: { name, phone } });
      await refreshUser(); // the navbar shows the new name too
      setMessage({ type: "success", text: "Profile saved." });
      toast.success("Profile saved");
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : null;
      setMessage({ type: "error", text: apiErr?.message ?? "Could not save your profile." });
      setFieldErrors(apiErr?.fieldErrors ?? {});
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card title="Personal details" description="Your name and mobile number are used for deliveries.">
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {message && <Alert type={message.type}>{message.text}</Alert>}
        <Field label="Email" name="email" value={user.email} disabled hint="Email cannot be changed." />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" name="name" value={name} onChange={(e) => setName(e.target.value)} error={fieldErrors.name} />
          <Field
            label="Mobile number"
            name="phone"
            type="tel"
            placeholder="01712345678"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            error={fieldErrors.phone}
          />
        </div>
        <Button type="submit" loading={saving}>
          Save changes
        </Button>
      </form>
    </Card>
  );
}
