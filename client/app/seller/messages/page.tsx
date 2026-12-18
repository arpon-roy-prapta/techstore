"use client";

// Customer questions about this seller's products. (The seller layout already
// checks the role and wraps the page in Suspense.)
import ChatInbox from "@/components/chat/ChatInbox";

export default function SellerMessagesPage() {
  return (
    <>
      <title>Messages | TechStore Seller</title>
      <ChatInbox basePath="/seller/messages" title="Messages" />
    </>
  );
}