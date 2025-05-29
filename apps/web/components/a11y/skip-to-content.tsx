"use client";

import { useCallback, useState } from 'react';
import { cn } from '@/lib/utils';

interface SkipToContentProps {
  /**
   * The ID of the main content element to skip to
   */
  contentId: string;
  
  /**
   * Additional class names for the button
   */
  className?: string;
}

/**
 * SkipToContent component
 * 
 * This component provides a skip link that allows keyboard users to bypass
 * navigation and skip directly to the main content. The link is visually
 * hidden until it receives focus, making it accessible only to keyboard users.
 * 
 * It's an important accessibility feature for users who navigate with a keyboard,
 * especially those using screen readers or those with motor disabilities.
 * 
 * Usage:
 * 1. Add this component at the very beginning of your page
 * 2. Make sure your main content has the ID specified in contentId
 * 
 * Example:
 * ```
 * <SkipToContent contentId="main-content" />
 * <Header />
 * <main id="main-content">
 *   {/* Main content */}
 * </main>
 * ```
 */
export function SkipToContent({ contentId, className = '' }: SkipToContentProps) {
  const [isFocused, setIsFocused] = useState(false);
  
  const handleFocus = useCallback(() => {
    setIsFocused(true);
  }, []);
  
  const handleBlur = useCallback(() => {
    setIsFocused(false);
  }, []);
  
  const handleClick = useCallback((e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    
    // Find the target element
    const targetElement = document.getElementById(contentId);
    
    if (targetElement) {
      // Set focus to the target
      targetElement.focus();
      targetElement.setAttribute('tabindex', '-1');
      
      // Scroll to the target
      targetElement.scrollIntoView({ behavior: 'smooth' });
    }
  }, [contentId]);
  
  return (
    <a
      href={`#${contentId}`}
      onClick={handleClick}
      onFocus={handleFocus}
      onBlur={handleBlur}
      className={cn(
        'fixed top-0 left-0 z-50 p-2 m-2 bg-primary text-primary-foreground',
        'transform transition-transform duration-200 rounded-md',
        isFocused ? 'translate-y-0' : '-translate-y-full',
        'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
        className
      )}
    >
      Skip to main content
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