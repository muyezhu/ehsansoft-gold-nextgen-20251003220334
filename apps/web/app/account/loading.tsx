"use client";

import { Skeleton } from "@/components/ui/skeleton";

export default function AccountLoading() {
  return (
    <div className="container max-w-5xl mx-auto py-8 px-4">
      {/* Header skeleton */}
      <div className="mb-8">
        <Skeleton className="h-10 w-[280px] mb-3" />
        <Skeleton className="h-5 w-[450px]" />
      </div>
      
      {/* Profile card skeleton */}
      <div className="bg-card rounded-lg border border-border p-6 mb-8">
        <div className="flex flex-col md:flex-row gap-6">
          <div className="flex-shrink-0">
            <Skeleton className="h-24 w-24 rounded-full" />
          </div>
          <div className="flex-1 space-y-4">
            <Skeleton className="h-8 w-[200px]" />
            <Skeleton className="h-5 w-[320px]" />
            <div className="flex flex-wrap gap-3">
              <Skeleton className="h-9 w-32 rounded-md" />
              <Skeleton className="h-9 w-32 rounded-md" />
            </div>
          </div>
        </div>
      </div>
      
      {/* Account tabs skeleton */}
      <div className="mb-8">
        <div className="flex overflow-x-auto space-x-2 rtl:space-x-reverse p-1 border-b border-border">
          {Array(5).fill(0).map((_, i) => (
            <Skeleton key={i} className="h-10 w-32 rounded-md flex-shrink-0" />
          ))}
        </div>
      </div>
      
      {/* Account settings form skeleton */}
      <div className="bg-card rounded-lg border border-border p-6">
        <Skeleton className="h-6 w-[200px] mb-6" />
        
        <div className="space-y-8">
          {Array(4).fill(0).map((_, i) => (
            <div key={i} className="space-y-4">
              <Skeleton className="h-5 w-[150px]" />
              <Skeleton className="h-12 w-full rounded-md" />
              <Skeleton className="h-4 w-[350px]" />
            </div>
          ))}
          
          <div className="pt-4 border-t border-border">
            <div className="flex justify-end">
              <Skeleton className="h-10 w-[120px] rounded-md" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 