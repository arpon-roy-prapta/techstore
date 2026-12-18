"use client";

// Messages for shoppers: chats with sellers ("Ask the seller") and with
// TechStore support ("Get help" on an order).
import { Suspense } from "react";
import RequireRole from "@/components/RequireRole";
import ChatInbox from "@/components/chat/ChatInbox";
import { Spinner } from "@/components/ui";

export default function MessagesPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6">
      <title>Messages | TechStore</title>
      <Suspense fallback={<Spinner />}>
        <RequireRole roles={["CUSTOMER", "SELLER"]}>{() => <ChatInbox basePath="/messages" title="Messages" />}</RequireRole>
      </Suspense>
    </div>
  );
}