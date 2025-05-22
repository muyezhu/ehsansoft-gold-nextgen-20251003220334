"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface SkipToContentProps {
  contentId: string;
  className?: string;
  label?: string;
}

/**
 * SkipToContent component - allows keyboard users to bypass navigation
 * 
 * This component provides a way for keyboard users to skip directly to the main
 * content of the page, bypassing navigation menus and other repetitive elements.
 * It's only visible when focused, making it unobtrusive for mouse users.
 * 
 * @param contentId - The ID of the main content element to skip to
 * @param className - Additional classes to apply to the component
 * @param label - Custom label for the skip link (defaults to "Skip to content")
 */
export function SkipToContent({
  contentId,
  className,
  label = "Skip to content",
}: SkipToContentProps) {
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    
    // Find the target element
    const targetElement = document.getElementById(contentId);
    
    if (targetElement) {
      // Set focus to the target element
      targetElement.setAttribute("tabindex", "-1");
      targetElement.focus();
      
      // Scroll to the element
      targetElement.scrollIntoView({ behavior: "smooth" });
      
      // Add the contentId to the URL hash
      window.history.pushState(null, "", `#${contentId}`);
    }
  };

  return (
    <a
      href={`#${contentId}`}
      onClick={handleClick}
      className={cn(
        "sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 rtl:focus:left-auto rtl:focus:right-4",
        "z-50 bg-primary text-primary-foreground px-4 py-2 rounded-md",
        "focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
        className
      )}
    >
      {label}
    </a>
  );
}

/**
 * Example usage:
 * 
 * ```tsx
 * // In your layout component
 * <div>
 *   <SkipToContent contentId="main-content" />
 *   <header>...</header>
 *   <main id="main-content" tabIndex={-1}>
 *     {children}
 *   </main>
 * </div>
 * ```
 */ 