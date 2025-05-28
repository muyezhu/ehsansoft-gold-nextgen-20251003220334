import React from "react";
import { cn } from "@/lib/utils";

interface SpinnerProps {
  size?: "sm" | "md" | "lg";
  className?: string;
  fullPage?: boolean;
}

export function Spinner({ 
  size = "md", 
  className, 
  fullPage = false 
}: SpinnerProps) {
  const sizeClasses = {
    sm: "h-4 w-4 border-2",
    md: "h-8 w-8 border-2",
    lg: "h-12 w-12 border-3"
  };

  const spinner = (
    <div 
      className={cn(
        "animate-spin rounded-full border-t-transparent border-primary", 
        sizeClasses[size],
        className
      )} 
    />
  );

  if (fullPage) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-gray-100/80 z-50">
        {spinner}
      </div>
    );
  }

  return spinner;
}

export function LoadingOverlay({ className, children }: { className?: string, children?: React.ReactNode }) {
  return (
    <div className={cn("relative", className)}>
      {children}
      <div className="absolute inset-0 flex items-center justify-center bg-white/80 z-10 rounded-lg">
        <Spinner />
      </div>
    </div>
  );
}

export function SkeletonLoader({ className }: { className?: string }) {
  return (
    <div className={cn("animate-pulse bg-gray-200 rounded", className)} />
  );
} 