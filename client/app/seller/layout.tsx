import { Suspense } from "react";
import SellerShell from "@/components/seller/SellerShell";
import { Spinner } from "@/components/ui";

// Every page under /seller shares the seller sidebar
export default function SellerLayout({ children }: LayoutProps<"/seller">) {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 items-center justify-center py-24">
          <Spinner />
        </div>
      }
    >
      <SellerShell>{children}</SellerShell>
    </Suspense>
  );
}
