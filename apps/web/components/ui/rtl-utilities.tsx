 'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * RTLWrapper component adds RTL-appropriate styling to its children
 * 
 * Usage:
 * ```tsx
 * <RTLWrapper isRtl={isRtl}>
 *   <YourComponent />
 * </RTLWrapper>
 * ```
 */
interface RTLWrapperProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  isRtl?: boolean; // Explicitly set RTL mode
  autoDetect?: boolean; // Automatically detect from document.dir
  className?: string;
}

export function RTLWrapper({
  children,
  isRtl,
  autoDetect = true,
  className,
  ...props
}: RTLWrapperProps) {
  const [direction, setDirection] = React.useState<'ltr' | 'rtl'>('ltr');
  
  React.useEffect(() => {
    if (autoDetect && typeof document !== 'undefined') {
      setDirection(document.dir as 'ltr' | 'rtl' || 'ltr');
    }
  }, [autoDetect]);
  
  // If isRtl is explicitly provided, use it instead of autodetect
  const effectiveIsRtl = isRtl !== undefined ? isRtl : direction === 'rtl';
  
  return (
    <div 
      dir={effectiveIsRtl ? 'rtl' : 'ltr'}
      className={cn(
        effectiveIsRtl && 'rtl',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

/**
 * RTLFormGroup component adds proper alignment for form fields in RTL layouts
 * 
 * Usage:
 * ```tsx
 * <RTLFormGroup>
 *   <Label>Your Label</Label>
 *   <Input />
 * </RTLFormGroup>
 * ```
 */
interface RTLFormGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  isRtl?: boolean;
  autoDetect?: boolean;
}

export function RTLFormGroup({
  children,
  isRtl,
  autoDetect = true,
  className,
  ...props
}: RTLFormGroupProps) {
  return (
    <RTLWrapper
      isRtl={isRtl}
      autoDetect={autoDetect}
      className={cn('space-y-2', className)}
      {...props}
    >
      {children}
    </RTLWrapper>
  );
}

/**
 * RTLFloatingLabelInput wraps an input with a floating label that works in both LTR and RTL
 */
interface RTLFloatingLabelInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  isRtl?: boolean;
  autoDetect?: boolean;
  error?: string;
}

export function RTLFloatingLabelInput({
  label,
  isRtl,
  autoDetect = true,
  className,
  error,
  ...props
}: RTLFloatingLabelInputProps) {
  const id = React.useId();
  
  return (
    <RTLWrapper
      isRtl={isRtl}
      autoDetect={autoDetect}
      className="relative"
    >
      <input
        id={id}
        className={cn(
          "block w-full px-4 py-2 mt-2 text-foreground bg-background border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent peer placeholder-transparent",
          error && "border-destructive focus:ring-destructive",
          className
        )}
        placeholder={label}
        {...props}
      />
      <label
        htmlFor={id}
        className={cn(
          "absolute start-2 -top-2 px-1 text-xs text-muted-foreground bg-background peer-placeholder-shown:text-base peer-placeholder-shown:top-2 peer-placeholder-shown:start-4 transition-all peer-focus:-top-2 peer-focus:start-2 peer-focus:text-xs peer-focus:text-primary",
          error && "text-destructive peer-focus:text-destructive"
        )}
      >
        {label}
      </label>
      {error && (
        <p className="mt-1 text-xs text-destructive">{error}</p>
      )}
    </RTLWrapper>
  );
}