"use client";

import { Skeleton } from "@/components/ui/skeleton";

export default function GlobalLoading() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4">
      <div className="w-full max-w-6xl mx-auto space-y-8">
        {/* App logo/header skeleton */}
        <div className="flex justify-center mb-12">
          <Skeleton className="h-16 w-48" />
        </div>
        
        {/* Main content skeleton */}
        <div className="bg-card rounded-lg border border-border p-8 mb-6">
          <div className="space-y-6">
            <Skeleton className="h-8 w-2/3 mx-auto" />
            <Skeleton className="h-4 w-3/4 mx-auto" />
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-10">
              {Array(6).fill(0).map((_, i) => (
                <div key={i} className="p-4 border border-border rounded-lg">
                  <div className="flex flex-col space-y-4">
                    <Skeleton className="h-10 w-10 rounded-full mx-auto" />
                    <Skeleton className="h-5 w-3/4 mx-auto" />
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-8 w-24 mx-auto rounded-md" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        
        {/* Loading indicators */}
        <div className="flex justify-center items-center space-x-4 rtl:space-x-reverse">
          <div className="relative w-16 h-16">
            <div className="absolute top-0 right-0 left-0 bottom-0 flex items-center justify-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
            <div className="absolute top-0 right-0 left-0 bottom-0 flex items-center justify-center">
              <div className="animate-ping rounded-full h-4 w-4 bg-primary"></div>
            </div>
          </div>
          <Skeleton className="h-6 w-32" />
        </div>
      </div>
    </div>
  );
} 