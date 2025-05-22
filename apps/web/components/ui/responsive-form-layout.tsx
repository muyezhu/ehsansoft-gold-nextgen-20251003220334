'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * Responsive form layout component that handles both desktop and mobile layouts
 * with proper RTL support
 */
interface ResponsiveFormLayoutProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  maxWidth?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'full';
  innerClassName?: string;
}

export function ResponsiveFormLayout({
  children,
  className,
  maxWidth = 'md',
  innerClassName,
  ...props
}: ResponsiveFormLayoutProps) {
  const maxWidthClasses = {
    xs: 'max-w-xs',
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    full: 'max-w-full'
  };
  
  return (
    <div 
      className={cn(
        'w-full flex justify-center items-start py-4 sm:py-6',
        className
      )}
      {...props}
    >
      <div className={cn(
        'w-full px-4 sm:px-6',
        maxWidthClasses[maxWidth],
        innerClassName
      )}>
        {children}
      </div>
    </div>
  );
}

/**
 * Two-column form layout that stacks on mobile and supports RTL
 */
interface FormGridProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  columns?: 1 | 2 | 3;
  gapX?: string;
  gapY?: string;
  stackBelow?: 'sm' | 'md' | 'lg' | 'never';
}

export function FormGrid({
  children,
  className,
  columns = 2,
  gapX = 'gap-x-6',
  gapY = 'gap-y-4',
  stackBelow = 'sm',
  ...props
}: FormGridProps) {
  const columnsClass = {
    1: '',
    2: stackBelow === 'never' 
      ? 'grid-cols-2'
      : `grid-cols-1 ${stackBelow}:grid-cols-2`,
    3: stackBelow === 'never'
      ? 'grid-cols-3'
      : `grid-cols-1 ${stackBelow}:grid-cols-3`,
  };
  
  return (
    <div
      className={cn(
        'grid',
        columnsClass[columns],
        gapX,
        gapY,
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

/**
 * Form action buttons container that handles positioning for desktop and mobile
 * As well as proper RTL layout support
 */
interface FormActionsProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  align?: 'start' | 'end' | 'center' | 'between';
  direction?: 'row' | 'row-reverse' | 'col' | 'col-reverse';
  stackBelow?: 'sm' | 'md' | 'lg' | 'never';
  reverseOnRtl?: boolean;
}

export function FormActions({
  children,
  className,
  align = 'end',
  direction = 'row',
  stackBelow = 'sm',
  reverseOnRtl = true,
  ...props
}: FormActionsProps) {
  const alignClass = {
    'start': 'justify-start',
    'end': 'justify-end',
    'center': 'justify-center',
    'between': 'justify-between',
  };
  
  const directionClass = {
    'row': 'flex-row',
    'row-reverse': 'flex-row-reverse',
    'col': 'flex-col',
    'col-reverse': 'flex-col-reverse',
  };
  
  return (
    <div
      className={cn(
        'flex gap-3 mt-6 pt-4 border-t',
        directionClass[direction],
        alignClass[align],
        stackBelow === 'never' ? '' : `flex-col ${stackBelow}:${directionClass[direction]}`,
        reverseOnRtl && 'rtl:flex-row-reverse',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
} 