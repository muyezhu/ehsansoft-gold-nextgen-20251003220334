"use client";

import { Skeleton } from "@/components/ui/skeleton";

export default function SecurityLoading() {
  return (
    <div className="container max-w-5xl mx-auto py-8 px-4">
      {/* Header skeleton */}
      <div className="mb-8">
        <Skeleton className="h-10 w-[300px] mb-3" />
        <Skeleton className="h-5 w-[500px]" />
      </div>
      
      {/* Security cards skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {Array(4).fill(0).map((_, i) => (
          <div key={i} className="bg-card rounded-lg border border-border p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <Skeleton className="h-6 w-[150px] mb-2" />
                <Skeleton className="h-4 w-[250px]" />
              </div>
              <Skeleton className="h-10 w-10 rounded-full" />
            </div>
            <div className="space-y-3 mb-4">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-[90%]" />
              <Skeleton className="h-4 w-[80%]" />
            </div>
            <div className="flex justify-end">
              <Skeleton className="h-9 w-[120px] rounded-md" />
            </div>
          </div>
        ))}
      </div>
      
      {/* Additional security settings skeleton */}
      <div className="bg-card rounded-lg border border-border p-6 mb-8">
        <Skeleton className="h-6 w-[200px] mb-6" />
        
        <div className="space-y-6">
          {Array(3).fill(0).map((_, i) => (
            <div key={i} className="flex flex-col space-y-3">
              <Skeleton className="h-5 w-[180px]" />
              <Skeleton className="h-10 w-full rounded-md" />
              <Skeleton className="h-4 w-[70%]" />
            </div>
          ))}
        </div>
        
        <div className="mt-8">
          <Skeleton className="h-10 w-[160px] rounded-md" />
        </div>
      </div>
    </div>
  );
} 