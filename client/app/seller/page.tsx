"use client";

import Link from "next/link";
import { Boxes, ClipboardList, MessageSquare } from "lucide-react";
import RequireRole from "@/components/RequireRole";
import { Card, StatusBadge } from "@/components/ui";

// Seller dashboard. Product, order and chat management arrive in later features.
export default function SellerDashboard() {
  const tiles = [
    { icon: Boxes, title: "Products & stock", text: "Add, edit and remove products. Coming in the next feature." },
    { icon: ClipboardList, title: "Orders", text: "See and update your orders. Coming soon." },
    { icon: MessageSquare, title: "Customer chats", text: "Answer product questions in real time. Coming soon." },
  ];

  return (
    <RequireRole roles={["SELLER"]}>
      {(user) => (
        <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:py-10">
          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium text-blue-600">Seller dashboard</p>
            <h1 className="flex flex-wrap items-center gap-3 text-2xl font-bold text-zinc-900">
              {user.sellerProfile?.storeName ?? "My shop"}
              {user.sellerProfile && <StatusBadge status={user.sellerProfile.status} />}
            </h1>
            <p className="text-sm text-zinc-500">Welcome back, {user.name}.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {tiles.map(({ icon: Icon, title, text }) => (
              <Card key={title}>
                <Icon className="h-8 w-8 text-blue-600" />
                <p className="mt-3 font-semibold text-zinc-900">{title}</p>
                <p className="mt-1 text-sm text-zinc-500">{text}</p>
              </Card>
            ))}
          </div>
          <Link href="/account" className="inline-block text-sm font-medium text-blue-600 hover:underline">
            Edit my profile and password
          </Link>
        </div>
      )}
    </RequireRole>
  );
}
