import { Suspense } from "react";
import ComparePage from "@/components/product/ComparePage";

// /compare?products=a,b,c  -> products side by side
export default function Compare() {
  return (
    <Suspense fallback={<div className="flex-1" />}>
      <ComparePage />
    </Suspense>
  );
}
