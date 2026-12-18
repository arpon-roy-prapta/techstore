import { ProductGridSkeleton, Skeleton } from "@/components/feedback/Skeletons";

// Product list while it loads
export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-4 px-4 py-6">
      <Skeleton className="h-8 w-48" />
      <ProductGridSkeleton />
    </div>
  );
}