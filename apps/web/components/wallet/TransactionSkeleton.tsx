import React from "react";
import { SkeletonLoader } from "@/components/ui/spinner";

interface TransactionSkeletonProps {
  count?: number;
}

export function TransactionSkeleton({ count = 3 }: TransactionSkeletonProps) {
  return (
    <div className="space-y-3 sm:space-y-4">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="border border-gray-100 rounded-lg p-3 sm:p-4">
          <div className="flex justify-between">
            <div className="w-full">
              <div className="flex items-center mb-2">
                <SkeletonLoader className="w-4 h-4 rounded-full mr-2" />
                <SkeletonLoader className="w-20 h-4 rounded" />
              </div>
              <SkeletonLoader className="w-24 h-3 rounded mb-2" />
              <SkeletonLoader className="w-32 h-3 rounded" />
            </div>
            <div className="flex flex-col items-end">
              <SkeletonLoader className="w-16 h-5 rounded mb-2" />
              <SkeletonLoader className="w-24 h-3 rounded" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
} 