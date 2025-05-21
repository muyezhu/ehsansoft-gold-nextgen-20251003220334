"use client";

import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
  return (
    <div className="flex flex-1 pr-[280px]">
      <main className="flex-1 p-6 w-full">
        {/* Header Skeleton */}
        <div className="mb-8">
          <Skeleton className="h-10 w-[300px] mb-2" />
          <Skeleton className="h-5 w-[200px]" />
        </div>

        {/* Dashboard Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-card rounded-lg border border-border p-6">
              <Skeleton className="h-6 w-[120px] mb-3" />
              <Skeleton className="h-10 w-[150px] mb-2" />
              <Skeleton className="h-4 w-full" />
            </div>
          ))}
        </div>

        {/* Charts Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="bg-card rounded-lg border border-border p-6">
            <Skeleton className="h-6 w-[150px] mb-4" />
            <Skeleton className="h-[200px] w-full rounded-md" />
          </div>
          <div className="bg-card rounded-lg border border-border p-6">
            <Skeleton className="h-6 w-[180px] mb-4" />
            <Skeleton className="h-[200px] w-full rounded-md" />
          </div>
        </div>

        {/* Table Skeleton */}
        <div className="bg-card rounded-lg border border-border p-6">
          <Skeleton className="h-6 w-[150px] mb-4" />
          <div className="space-y-3">
            <Skeleton className="h-10 w-full" />
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </div>
      </main>
    </div>
  );
} 