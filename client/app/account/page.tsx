"use client";

import Link from "next/link";
import { Store } from "lucide-react";
import RequireRole from "@/components/RequireRole";
import ProfileForm from "@/components/account/ProfileForm";
import PasswordForm from "@/components/account/PasswordForm";
import AddressBook from "@/components/account/AddressBook";
import { Card, StatusBadge } from "@/components/ui";
import type { User } from "@/lib/types";

// Small card about selling on TechStore, different for each situation
function SellerCard({ user }: { user: User }) {
  if (user.role === "ADMIN") return null;
  const profile = user.sellerProfile;

  return (
    <Card>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <Store className="h-10 w-10 shrink-0 rounded-xl bg-blue-50 p-2 text-blue-600" />
        <div className="flex-1">
          {!profile && (
            <>
              <p className="font-semibold text-zinc-900">Sell on TechStore</p>
              <p className="text-sm text-zinc-500">Open your own shop and reach customers across Bangladesh.</p>
            </>
          )}
          {profile && (
            <>
              <p className="flex items-center gap-2 font-semibold text-zinc-900">
                {profile.storeName} <StatusBadge status={profile.status} />
              </p>
              <p className="text-sm text-zinc-500">
                {profile.status === "PENDING" && "Your application is waiting for admin approval."}
                {profile.status === "APPROVED" && "Your shop is open. Manage it from the seller dashboard."}
                {profile.status === "REJECTED" && "Your application was not approved. You can update it and apply again."}
                {profile.status === "SUSPENDED" && "Your shop is suspended. Please contact support."}
              </p>
            </>
          )}
        </div>
        {!profile || profile.status === "REJECTED" ? (
          <Link href="/account/become-seller" className="rounded-lg bg-blue-600 px-4 py-2 text-center text-sm font-medium text-white hover:bg-blue-700">
            {profile ? "Apply again" : "Become a seller"}
          </Link>
        ) : (
          profile.status === "APPROVED" && (
            <Link href="/seller" className="rounded-lg border border-zinc-300 px-4 py-2 text-center text-sm font-medium text-zinc-800 hover:bg-zinc-50">
              Seller dashboard
            </Link>
          )
        )}
      </div>
    </Card>
  );
}

export default function AccountPage() {
  return (
    <RequireRole>
      {(user) => (
        <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 sm:py-10">
          <div>
            <h1 className="text-2xl font-bold text-zinc-900">My profile</h1>
            <p className="text-sm text-zinc-500">Manage your details, password and delivery addresses.</p>
          </div>
          <SellerCard user={user} />
          <ProfileForm user={user} />
          <AddressBook />
          <PasswordForm />
        </div>
      )}
    </RequireRole>
  );
}
