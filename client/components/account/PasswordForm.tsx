"use client";

import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { Alert, Button, Card, Field } from "@/components/ui";

export default function PasswordForm() {
  const empty = { currentPassword: "", newPassword: "", confirm: "" };
  const [form, setForm] = useState(empty);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  function update(e: React.ChangeEvent<HTMLInputElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setFieldErrors({});
    if (form.newPassword !== form.confirm) {
      setFieldErrors({ confirm: "Passwords do not match" });
      return;
    }
    setSaving(true);
    try {
      await api("/users/me/password", {
        method: "PATCH",
        body: { currentPassword: form.currentPassword, newPassword: form.newPassword },
      });
      setForm(empty);
      setMessage({ type: "success", text: "Password changed." });
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : null;
      setMessage({ type: "error", text: apiErr?.message ?? "Could not change your password." });
      setFieldErrors(apiErr?.fieldErrors ?? {});
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card title="Change password">
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {message && <Alert type={message.type}>{message.text}</Alert>}
        <Field
          label="Current password"
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          value={form.currentPassword}
          onChange={update}
          error={fieldErrors.currentPassword}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="New password"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            hint="At least 8 characters, with a letter and a number."
            value={form.newPassword}
            onChange={update}
            error={fieldErrors.newPassword}
          />
          <Field
            label="Confirm new password"
            name="confirm"
            type="password"
            autoComplete="new-password"
            value={form.confirm}
            onChange={update}
            error={fieldErrors.confirm}
          />
        </div>
        <Button type="submit" loading={saving}>
          Update password
        </Button>
      </form>
    </Card>
  );
}
