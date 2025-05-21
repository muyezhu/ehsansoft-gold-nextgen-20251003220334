"use client";

import { Skeleton } from "@/components/ui/skeleton";

export default function WithdrawLoading() {
  return (
    <div className="container max-w-4xl mx-auto py-8 px-4">
      {/* Header skeleton */}
      <div className="mb-8 text-center">
        <Skeleton className="h-10 w-[300px] mx-auto mb-3" />
        <Skeleton className="h-5 w-[500px] mx-auto" />
      </div>
      
      {/* Balance card skeleton */}
      <div className="bg-card rounded-lg border border-border p-6 mb-8">
        <div className="flex justify-between items-center mb-4">
          <Skeleton className="h-6 w-[150px]" />
          <Skeleton className="h-6 w-[100px]" />
        </div>
        
        <div className="bg-muted/40 p-4 rounded-lg mb-4">
          <div className="flex justify-between items-center">
            <Skeleton className="h-8 w-[150px]" />
            <Skeleton className="h-10 w-[180px]" />
          </div>
        </div>
      </div>
      
      {/* Withdrawal form skeleton */}
      <div className="bg-card rounded-lg border border-border p-6 mb-8">
        <Skeleton className="h-6 w-[200px] mb-6" />
        
        {/* Bank account selection skeleton */}
        <div className="mb-6">
          <Skeleton className="h-5 w-[150px] mb-3" />
          <Skeleton className="h-12 w-full rounded-md mb-1" />
          <Skeleton className="h-4 w-[250px]" />
        </div>
        
        {/* Amount input skeleton */}
        <div className="mb-6">
          <Skeleton className="h-5 w-[120px] mb-3" />
          <Skeleton className="h-12 w-full rounded-md mb-1" />
          <div className="flex flex-wrap gap-3 mt-3">
            {Array(3).fill(0).map((_, i) => (
              <Skeleton key={i} className="h-9 w-20 rounded-md" />
            ))}
          </div>
        </div>
        
        {/* Description skeleton */}
        <div className="mb-8">
          <Skeleton className="h-5 w-[150px] mb-3" />
          <Skeleton className="h-24 w-full rounded-md" />
        </div>
        
        {/* Submit button skeleton */}
        <Skeleton className="h-12 w-full rounded-md" />
      </div>
      
      {/* Withdrawal history skeleton */}
      <div className="bg-card rounded-lg border border-border p-6">
        <Skeleton className="h-6 w-[180px] mb-6" />
        
        <div className="overflow-hidden">
          <Skeleton className="h-10 w-full mb-4" /> {/* Table header */}
          
          {/* Transaction rows */}
          {Array(3).fill(0).map((_, i) => (
            <div key={i} className="flex items-center mb-4">
              <Skeleton className="h-14 w-full rounded-md" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
} 