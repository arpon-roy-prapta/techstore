"use client";

// The customer support inbox: every "Get help" chat, shared by all admins.
import { Suspense } from "react";
import Link from "next/link";
import RequireRole from "@/components/RequireRole";
import ChatInbox from "@/components/chat/ChatInbox";
import { Spinner } from "@/components/ui";

export default function AdminMessagesPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6">
      <title>Support inbox | TechStore Admin</title>
      <Link href="/admin" className="text-sm text-blue-600 hover:underline">
        ‹ Admin dashboard
      </Link>
      <Suspense fallback={<Spinner />}>
        <RequireRole roles={["ADMIN"]}>{() => <ChatInbox basePath="/admin/messages" title="Support inbox" />}</RequireRole>
      </Suspense>
    </div>
  );
}