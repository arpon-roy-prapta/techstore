"use client";

// Admin: find user accounts and block or unblock them.
// A blocked user can't log in, and their current session stops working.
// Filters live in the URL (?search=&role=&status=&page=) so a view can be shared.
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import RequireRole from "@/components/RequireRole";
import Pagination from "@/components/catalog/Pagination";
import ConfirmDialog from "@/components/seller/ConfirmDialog";
import { api, ApiError } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import type { Pagination as PageInfo, Role } from "@/lib/types";
import { Alert, Button, Spinner } from "@/components/ui";

type AdminUser = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  isActive: boolean;
  createdAt: string;
  sellerProfile: { storeName: string; status: string } | null;
  orderCount: number;
};

const ROLE_LABEL: Record<Role, string> = { CUSTOMER: "Customer", SELLER: "Seller", ADMIN: "Admin" };

export default function AdminUsersPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <title>Users | TechStore Admin</title>
      <Link href="/admin" className="text-sm text-blue-600 hover:underline">
        ‹ Admin dashboard
      </Link>
      <h1 className="mb-4 mt-1 text-2xl font-bold text-zinc-900">Users</h1>
      <Suspense fallback={<Spinner />}>
        <RequireRole roles={["ADMIN"]}>{(me) => <UsersTable myId={me.id} />}</RequireRole>
      </Suspense>
    </div>
  );
}

function UsersTable({ myId }: { myId: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const search = params.get("search") ?? "";
  const role = params.get("role") ?? "ALL";
  const status = params.get("status") ?? "all";
  const page = Number(params.get("page") ?? 1);

  // Search box: typed text updates the URL after a short pause
  const [text, setText] = useState(search);
  useEffect(() => {
    const t = setTimeout(() => {
      if (text.trim() !== search) setParam({ search: text.trim() });
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the text changes
  }, [text]);

  function setParam(changes: Record<string, string>) {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) {
      if (v && v !== "ALL" && v !== "all") next.set(k, v);
      else next.delete(k);
    }
    if (!("page" in changes)) next.delete("page"); // a new filter starts at page 1
    router.replace(`${pathname}?${next}`, { scroll: false });
  }

  const query = new URLSearchParams({ role, status, page: String(page), ...(search ? { q: search } : {}) });
  const { data, error, loading, reload } = useApi<{ users: AdminUser[]; pagination: PageInfo }>(`/admin/users?${query}`);

  const [confirming, setConfirming] = useState<AdminUser | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function toggle(user: AdminUser) {
    setBusy(true);
    setNotice(null);
    try {
      await api(`/admin/users/${user.id}`, { method: "PATCH", body: { isActive: !user.isActive } });
      setNotice({ type: "success", text: `${user.name} was ${user.isActive ? "blocked" : "unblocked"}.` });
      reload();
    } catch (err) {
      setNotice({ type: "error", text: err instanceof ApiError ? err.message : "Could not update the account." });
    } finally {
      setBusy(false);
      setConfirming(null);
    }
  }

  const select = "rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm";

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Search users</span>
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Search by name, email or phone"
            className="w-full rounded-lg border border-zinc-300 py-2 pl-9 pr-3 text-sm"
          />
        </label>
        <select aria-label="Role" value={role} onChange={(e) => setParam({ role: e.target.value })} className={select}>
          <option value="ALL">All roles</option>
          <option value="CUSTOMER">Customers</option>
          <option value="SELLER">Sellers</option>
          <option value="ADMIN">Admins</option>
        </select>
        <select aria-label="Status" value={status} onChange={(e) => setParam({ status: e.target.value })} className={select}>
          <option value="all">Active and blocked</option>
          <option value="active">Active only</option>
          <option value="blocked">Blocked only</option>
        </select>
      </div>

      {notice && <Alert type={notice.type}>{notice.text}</Alert>}
      {error && <Alert type="error">{error}</Alert>}
      {!data && !error && <Spinner />}

      {data && (
        <>
          <p className="text-sm text-zinc-500">
            {data.pagination.total} {data.pagination.total === 1 ? "account" : "accounts"}
          </p>
          <ul className={`divide-y divide-zinc-100 rounded-2xl border border-zinc-200 bg-white ${loading ? "opacity-60" : ""}`}>
            {data.users.length === 0 && <li className="p-6 text-center text-sm text-zinc-500">No accounts match.</li>}
            {data.users.map((u) => (
              <li key={u.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${
                    u.isActive ? "bg-blue-600" : "bg-zinc-400"
                  }`}
                >
                  {u.name.charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-zinc-900">{u.name}</p>
                    <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700">{ROLE_LABEL[u.role]}</span>
                    {!u.isActive && (
                      <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">Blocked</span>
                    )}
                  </div>
                  <p className="truncate text-sm text-zinc-500">
                    {u.email}
                    {u.phone ? ` · ${u.phone}` : ""}
                  </p>
                  <p className="text-xs text-zinc-400">
                    Joined {new Date(u.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                    {` · ${u.orderCount} order${u.orderCount === 1 ? "" : "s"}`}
                    {u.sellerProfile && ` · Shop: ${u.sellerProfile.storeName} (${u.sellerProfile.status.toLowerCase()})`}
                  </p>
                </div>
                {u.role !== "ADMIN" && u.id !== myId && (
                  <Button
                    variant={u.isActive ? "secondary" : "primary"}
                    className={u.isActive ? "text-red-600 hover:bg-red-50" : ""}
                    onClick={() => setConfirming(u)}
                  >
                    {u.isActive ? "Block" : "Unblock"}
                  </Button>
                )}
              </li>
            ))}
          </ul>
          {data.pagination.totalPages > 1 && (
            <Pagination page={page} totalPages={data.pagination.totalPages} onPage={(p) => setParam({ page: String(p) })} />
          )}
        </>
      )}

      {confirming && (
        <ConfirmDialog
          title={confirming.isActive ? `Block ${confirming.name}?` : `Unblock ${confirming.name}?`}
          confirmLabel={confirming.isActive ? "Yes, block" : "Yes, unblock"}
          loading={busy}
          onConfirm={() => toggle(confirming)}
          onCancel={() => setConfirming(null)}
        >
          <p>
            {confirming.isActive
              ? "They will be logged out and won't be able to log in until you unblock them. Their orders and data are kept."
              : "They will be able to log in again."}
          </p>
        </ConfirmDialog>
      )}
    </div>
  );
}
