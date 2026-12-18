import { PageSkeleton } from "@/components/feedback/Skeletons";

// Shown while any page is loading (Next.js uses this file automatically)
export default function Loading() {
  return <PageSkeleton />;
}