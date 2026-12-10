import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="grid gap-4 p-4 md:p-6 xl:grid-cols-3" aria-busy="true" aria-label="Memuat">
      <Skeleton className="h-14 xl:col-span-3" />
      <Skeleton className="h-40 xl:col-span-3" />
      <Skeleton className="h-80 xl:col-span-2" />
      <Skeleton className="h-80" />
    </div>
  );
}
