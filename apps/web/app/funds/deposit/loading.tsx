"use client";

import { Skeleton } from "@/components/ui/skeleton";

export default function DepositLoading() {
  return (
    <div className="container max-w-4xl mx-auto py-8 px-4">
      {/* Header skeleton */}
      <div className="mb-8 text-center">
        <Skeleton className="h-10 w-[300px] mx-auto mb-3" />
        <Skeleton className="h-5 w-[500px] mx-auto" />
      </div>
      
      {/* Payment methods skeleton */}
      <div className="bg-card rounded-lg border border-border p-6 mb-8">
        <Skeleton className="h-6 w-[200px] mb-6" />
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          {Array(3).fill(0).map((_, i) => (
            <div key={i} className="p-4 border border-border rounded-lg">
              <div className="flex flex-col items-center space-y-3">
                <Skeleton className="h-12 w-12 rounded-full" />
                <Skeleton className="h-5 w-[100px]" />
              </div>
            </div>
          ))}
        </div>
      </div>
      
      {/* Amount input skeleton */}
      <div className="bg-card rounded-lg border border-border p-6 mb-8">
        <Skeleton className="h-6 w-[150px] mb-4" />
        <Skeleton className="h-14 w-full rounded-md mb-4" />
        
        <div className="flex flex-wrap gap-3 mb-6">
          {Array(4).fill(0).map((_, i) => (
            <Skeleton key={i} className="h-9 w-20 rounded-md" />
          ))}
        </div>
        
        <div className="flex flex-col space-y-3 mb-6">
          <Skeleton className="h-5 w-[120px]" />
          <Skeleton className="h-14 w-full rounded-md" />
        </div>
        
        <Skeleton className="h-12 w-full rounded-md" />
      </div>
      
      {/* Bank information skeleton */}
      <div className="bg-card rounded-lg border border-border p-6">
        <Skeleton className="h-6 w-[180px] mb-4" />
        
        <div className="space-y-4">
          {Array(3).fill(0).map((_, i) => (
            <div key={i} className="flex justify-between items-center py-2 border-b border-border">
              <Skeleton className="h-5 w-[120px]" />
              <Skeleton className="h-5 w-[200px]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
} 