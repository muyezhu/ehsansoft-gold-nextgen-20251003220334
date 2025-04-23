import React from "react";
import { cn } from "./utils";

export interface HeadingProps {
  children: React.ReactNode;
  size?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl";
  className?: string;
  as?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
}

const sizeClassNames = {
  xs: "text-xs font-medium",
  sm: "text-sm font-medium",
  md: "text-base font-semibold",
  lg: "text-lg font-semibold",
  xl: "text-xl font-bold",
  "2xl": "text-2xl font-extrabold",
};

export function Heading({
  children,
  size = "md",
  className,
  as: Component = "h2",
}: HeadingProps) {
  return (
    <Component className={cn(sizeClassNames[size], className)}>
      {children}
    </Component>
  );
} 