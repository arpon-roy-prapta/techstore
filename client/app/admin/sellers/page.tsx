"use client";

// Admin: review seller applications and approve or reject them.
import { useCallback, useEffect, useState } from "react";
import RequireRole from "@/components/RequireRole";
import { api, ApiError } from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import type { SellerApplication, SellerStatus } from "@/lib/types";
import { Alert, Button, Card, Spinner, StatusBadge } from "@/components/ui";

const tabs: { label: string; value: SellerStatus | "" }[] = [
  { label: "Pending", value: "PENDING" },
  { label: "Approved", value: "APPROVED" },
  { label: "Rejected", value: "REJECTED" },
  { label: "All", value: "" },
];

function SellerApprovals() {
  const toast = useToast();
  const [status, setStatus] = useState<SellerStatus | "">("PENDING");
  const [sellers, setSellers] = useState<SellerApplication[] | null>(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchSellers = useCallback(
    () => api<{ sellers: SellerApplication[] }>(`/admin/sellers${status ? `?status=${status}` : ""}`),
    [status],
  );

  // Reload whenever the selected tab changes
  useEffect(() => {
    let cancelled = false;
    fetchSellers()
      .then((data) => !cancelled && setSellers(data.sellers))
      .catch((err) => !cancelled && setError(err instanceof ApiError ? err.message : "Could not load sellers."));
    return () => {
      cancelled = true;
    };
  }, [fetchSellers]);

  function changeTab(value: SellerStatus | "") {
    setSellers(null);
    setStatus(value);
  }

  async function decide(id: string, decision: "APPROVED" | "REJECTED") {
    setBusyId(id);
    setError("");
    try {
      await api(`/admin/sellers/${id}`, { method: "PATCH", body: { status: decision } });
      setSellers((await fetchSellers()).sellers);
      toast.success(decision === "APPROVED" ? "Seller approved" : "Application rejected");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save the decision.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-1 overflow-x-auto rounded-xl bg-zinc-100 p-1">
        {tabs.map((t) => (
          <button
            key={t.label}
            onClick={() => changeTab(t.value)}
            className={`flex-1 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition ${
              status === t.value ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-600 hover:text-zinc-900"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && <Alert type="error">{error}</Alert>}

      {sellers === null ? (
        <div className="py-10 text-center">
          <Spinner />
        </div>
      ) : sellers.length === 0 ? (
        <Card>
          <p className="py-6 text-center text-sm text-zinc-500">No applications here.</p>
        </Card>
      ) : (
        sellers.map((s) => (
          <Card key={s.id}>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <div className="flex-1 space-y-1 text-sm">
                <p className="flex items-center gap-2 text-base font-semibold text-zinc-900">
                  {s.storeName} <StatusBadge status={s.status} />
                </p>
                <p className="text-zinc-600">
                  {s.user?.name} · {s.user?.email}
                </p>
                <p className="text-zinc-600">Phone: {s.phone ?? "-"}</p>
                <p className="text-zinc-600">Address: {s.address ?? "-"}</p>
                {s.description && <p className="text-zinc-500">&ldquo;{s.description}&rdquo;</p>}
                <p className="text-xs text-zinc-400">Applied {new Date(s.createdAt).toLocaleDateString("en-GB")}</p>
              </div>
              <div className="flex gap-2">
                {s.status !== "APPROVED" && (
                  <Button loading={busyId === s.id} onClick={() => decide(s.id, "APPROVED")}>
                    Approve
                  </Button>
                )}
                {s.status === "PENDING" && (
                  <Button variant="secondary" disabled={busyId === s.id} onClick={() => decide(s.id, "REJECTED")}>
                    Reject
                  </Button>
                )}
              </div>
            </div>
          </Card>
        ))
      )}
    </div>
  );
}

export default function AdminSellersPage() {
  return (
    <RequireRole roles={["ADMIN"]}>
      {() => (
        <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8 sm:py-10">
          <div>
            <p className="text-sm font-medium text-blue-600">Admin</p>
            <h1 className="text-2xl font-bold text-zinc-900">Seller approvals</h1>
            <p className="text-sm text-zinc-500">Approving a seller turns their account into a seller account.</p>
          </div>
          <SellerApprovals />
        </div>
      )}
    </RequireRole>
  );
}
