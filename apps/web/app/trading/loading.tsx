"use client";

import { Skeleton } from "@/components/ui/skeleton";

export default function TradingLoading() {
  return (
    <div className="container max-w-full mx-auto py-4 px-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left sidebar - Market data and chart */}
        <div className="lg:col-span-2">
          {/* Chart header */}
          <div className="flex justify-between items-center mb-4">
            <Skeleton className="h-8 w-[180px]" />
            <div className="flex space-x-2 rtl:space-x-reverse">
              {Array(4).fill(0).map((_, i) => (
                <Skeleton key={i} className="h-8 w-12 rounded-md" />
              ))}
            </div>
          </div>
          
          {/* Price chart skeleton */}
          <div className="bg-card border border-border rounded-lg p-4 mb-6">
            <div className="flex justify-between items-center mb-4">
              <Skeleton className="h-7 w-[120px]" />
              <div className="flex space-x-2 rtl:space-x-reverse">
                <Skeleton className="h-6 w-24 rounded-md" />
                <Skeleton className="h-6 w-24 rounded-md" />
              </div>
            </div>
            <Skeleton className="h-[400px] w-full rounded-md" />
          </div>
          
          {/* Market data */}
          <div className="bg-card border border-border rounded-lg p-4">
            <Skeleton className="h-6 w-[150px] mb-4" />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {Array(8).fill(0).map((_, i) => (
                <div key={i} className="p-3 border border-border rounded-md">
                  <Skeleton className="h-4 w-[80px] mb-2" />
                  <Skeleton className="h-6 w-[100px]" />
                </div>
              ))}
            </div>
          </div>
        </div>
        
        {/* Right sidebar - Trading form */}
        <div className="lg:col-span-1">
          <div className="bg-card border border-border rounded-lg p-6">
            {/* Trade type tabs */}
            <div className="flex mb-6 border-b border-border">
              {Array(2).fill(0).map((_, i) => (
                <Skeleton key={i} className="h-10 w-1/2 mb-2" />
              ))}
            </div>
            
            {/* Trading form */}
            <div className="space-y-6">
              {/* Price input */}
              <div>
                <Skeleton className="h-5 w-[100px] mb-2" />
                <Skeleton className="h-12 w-full rounded-md" />
              </div>
              
              {/* Amount input */}
              <div>
                <Skeleton className="h-5 w-[100px] mb-2" />
                <Skeleton className="h-12 w-full rounded-md mb-2" />
                <div className="flex justify-between">
                  {Array(4).fill(0).map((_, i) => (
                    <Skeleton key={i} className="h-8 w-[60px] rounded-sm" />
                  ))}
                </div>
              </div>
              
              {/* Total calculation */}
              <div className="p-4 bg-muted/40 rounded-md">
                <Skeleton className="h-5 w-[120px] mb-2" />
                <Skeleton className="h-7 w-[150px]" />
              </div>
              
              {/* Submit buttons */}
              <div className="grid grid-cols-2 gap-4 pt-4">
                <Skeleton className="h-12 w-full rounded-md" />
                <Skeleton className="h-12 w-full rounded-md" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 