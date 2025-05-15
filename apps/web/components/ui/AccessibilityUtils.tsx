"use client";

import React, { useRef, useEffect, useCallback } from 'react';
import { LucideIcon } from 'lucide-react';

/**
 * SkipLink component allows keyboard users to skip navigation and get to main content
 */
export function SkipLink() {
  return (
    <a 
      href="#main-content" 
      className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:p-4 focus:bg-primary focus:text-white focus:top-0 focus:left-0"
    >
      Skip to main content
    </a>
  );
}

/**
 * VisuallyHidden component renders text for screen readers but hides it visually
 */
export function VisuallyHidden({ children }: { children: React.ReactNode }) {
  return (
    <span className="sr-only">{children}</span>
  );
}

/**
 * FocusTrap hook for trapping focus within a component (modals, dialogs, etc.)
 */
export function useFocusTrap(active: boolean = true) {
  const containerRef = useRef<HTMLDivElement>(null);
  
  const handleFocusTrap = useCallback((event: KeyboardEvent) => {
    if (!active || !containerRef.current) return;
    
    const focusableElements = containerRef.current.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    
    if (focusableElements.length === 0) return;
    
    const firstElement = focusableElements[0] as HTMLElement;
    const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement;
    
    // If shift+tab pressed and first element is focused, move to last element
    if (event.key === 'Tab' && event.shiftKey && document.activeElement === firstElement) {
      event.preventDefault();
      lastElement.focus();
    }
    
    // If tab pressed and last element is focused, move to first element
    if (event.key === 'Tab' && !event.shiftKey && document.activeElement === lastElement) {
      event.preventDefault();
      firstElement.focus();
    }
  }, [active]);
  
  useEffect(() => {
    if (!active) return;
    
    // Set focus to first focusable element when trap activates
    const focusFirstElement = () => {
      if (!containerRef.current) return;
      
      const focusableElements = containerRef.current.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      
      if (focusableElements.length > 0) {
        (focusableElements[0] as HTMLElement).focus();
      }
    };
    
    // Handle key events for focus trap
    document.addEventListener('keydown', handleFocusTrap);
    
    // Focus first element on mount with a small delay to ensure elements are rendered
    setTimeout(focusFirstElement, 100);
    
    return () => {
      document.removeEventListener('keydown', handleFocusTrap);
    };
  }, [active, handleFocusTrap]);
  
  return containerRef;
}

/**
 * LiveRegion component for announcements to screen readers
 */
export function LiveRegion({ 
  children, 
  ariaLive = "polite", 
  ariaAtomic = "true" 
}: { 
  children: React.ReactNode;
  ariaLive?: "off" | "polite" | "assertive";
  ariaAtomic?: "true" | "false";
}) {
  return (
    <div 
      aria-live={ariaLive} 
      aria-atomic={ariaAtomic}
      className="sr-only"
    >
      {children}
    </div>
  );
}

/**
 * usePreviousValue - a hook to compare current and previous values
 * Useful for announcing changes to screen readers
 */
export function usePreviousValue<T>(value: T): T | undefined {
  const ref = useRef<T>();
  
  useEffect(() => {
    ref.current = value;
  }, [value]);
  
  return ref.current;
}

/**
 * AccessibleIcon - wrapper for icons to ensure they have proper accessibility
 * This version explicitly supports Lucide icons
 */
interface AccessibleIconProps {
  icon: LucideIcon;
  label: string;
  className?: string;
}

export function AccessibleIcon({ 
  icon: Icon, 
  label,
  className = ""
}: AccessibleIconProps) {
  return (
    <span className={`inline-flex ${className}`} role="img" aria-label={label}>
      <Icon aria-hidden="true" />
    </span>
  );
}

/**
 * ScreenReaderOnly - Text that's only visible to screen readers
 */
export function ScreenReaderOnly({ label }: { label: string }) {
  return <span className="sr-only">{label}</span>;
}

/**
 * FocusScope - Wrapper for managing focus within a component
 */
export function FocusScope({ 
  children, 
  trapped = false,
  autoFocus = true,
}: { 
  children: React.ReactNode;
  trapped?: boolean;
  autoFocus?: boolean;
}) {
  const ref = useFocusTrap(trapped);
  
  return (
    <div ref={ref} tabIndex={-1}>
      {children}
    </div>
  );
} 