"use client";

import Link from "next/link";
import { ArrowRight, ClipboardList, FolderTree, Headset, ShieldCheck, Users } from "lucide-react";
import { useChat } from "@/context/ChatContext";
import RequireRole from "@/components/RequireRole";
import { Card } from "@/components/ui";

// Admin dashboard. "All orders", "Support inbox" and "Seller approvals" work so far.
export default function AdminDashboard() {
  const { unread } = useChat();
  const soon = [
    { icon: Users, title: "Users", text: "Block or unblock accounts. Coming soon." },
    { icon: FolderTree, title: "Categories & brands", text: "Manage the catalog structure. Coming soon." },
  ];

  return (
    <RequireRole roles={["ADMIN"]}>
      {(user) => (
        <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:py-10">
          <div>
            <p className="text-sm font-medium text-blue-600">Admin dashboard</p>
            <h1 className="text-2xl font-bold text-zinc-900">Hello, {user.name}</h1>
          </div>

          <Link href="/admin/orders" className="block">
            <Card>
              <div className="flex items-center gap-4">
                <ClipboardList className="h-10 w-10 rounded-xl bg-blue-50 p-2 text-blue-600" />
                <div className="flex-1">
                  <p className="font-semibold text-zinc-900">All orders</p>
                  <p className="text-sm text-zinc-500">See every order and update its status.</p>
                </div>
                <ArrowRight className="h-5 w-5 text-zinc-400" />
              </div>
            </Card>
          </Link>

          <Link href="/admin/messages" className="block">
            <Card>
              <div className="flex items-center gap-4">
                <Headset className="h-10 w-10 rounded-xl bg-blue-50 p-2 text-blue-600" />
                <div className="flex-1">
                  <p className="font-semibold text-zinc-900">Support inbox</p>
                  <p className="text-sm text-zinc-500">Answer customers&rsquo; &ldquo;Get help&rdquo; chats about their orders.</p>
                </div>
                {unread > 0 && (
                  <span className="rounded-full bg-red-500 px-2.5 py-0.5 text-xs font-bold text-white">{unread} unread</span>
                )}
                <ArrowRight className="h-5 w-5 text-zinc-400" />
              </div>
            </Card>
          </Link>

          <Link href="/admin/sellers" className="block">
            <Card>
              <div className="flex items-center gap-4">
                <ShieldCheck className="h-10 w-10 rounded-xl bg-blue-50 p-2 text-blue-600" />
                <div className="flex-1">
                  <p className="font-semibold text-zinc-900">Seller approvals</p>
                  <p className="text-sm text-zinc-500">Review &ldquo;Become a seller&rdquo; applications.</p>
                </div>
                <ArrowRight className="h-5 w-5 text-zinc-400" />
              </div>
            </Card>
          </Link>

          <div className="grid gap-4 sm:grid-cols-2">
            {soon.map(({ icon: Icon, title, text }) => (
              <Card key={title}>
                <Icon className="h-8 w-8 text-zinc-400" />
                <p className="mt-3 font-semibold text-zinc-900">{title}</p>
                <p className="mt-1 text-sm text-zinc-500">{text}</p>
              </Card>
            ))}
          </div>
        </div>
      )}
    </RequireRole>
  );
}
