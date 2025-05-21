"use client";

import { Skeleton } from "@/components/ui/skeleton";

export default function WalletLoading() {
  return (
    <div className="container max-w-5xl mx-auto py-8 px-4">
      {/* Header skeleton */}
      <div className="mb-8">
        <Skeleton className="h-10 w-[250px] mb-3" />
        <Skeleton className="h-5 w-[450px]" />
      </div>
      
      {/* Wallet cards grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {Array(3).fill(0).map((_, i) => (
          <div key={i} className="bg-card rounded-lg border border-border p-6">
            <div className="flex justify-between items-start mb-4">
              <Skeleton className="h-6 w-[120px]" />
              <Skeleton className="h-10 w-10 rounded-full" />
            </div>
            <Skeleton className="h-10 w-[180px] mb-4" />
            <div className="flex justify-between items-center">
              <Skeleton className="h-5 w-[100px]" />
              <Skeleton className="h-9 w-[100px] rounded-md" />
            </div>
          </div>
        ))}
      </div>
      
      {/* Recent transactions */}
      <div className="bg-card rounded-lg border border-border p-6">
        <Skeleton className="h-6 w-[200px] mb-6" />
        
        <div className="space-y-4">
          {Array(5).fill(0).map((_, i) => (
            <div key={i} className="flex justify-between items-center p-3 border-b border-border">
              <div className="flex items-center gap-3">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div>
                  <Skeleton className="h-5 w-[150px] mb-2" />
                  <Skeleton className="h-4 w-[100px]" />
                </div>
              </div>
              <div className="text-right">
                <Skeleton className="h-5 w-[120px] mb-2" />
                <Skeleton className="h-4 w-[80px] ml-auto" />
              </div>
            </div>
          ))}
        </div>
        
        <div className="flex justify-center mt-6">
          <Skeleton className="h-9 w-[150px] rounded-md" />
        </div>
      </div>
    </div>
  );
} 