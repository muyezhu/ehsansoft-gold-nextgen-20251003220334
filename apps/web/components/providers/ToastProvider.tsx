'use client';

import { useState, useEffect, ReactNode } from 'react';
import { 
  ToastProvider as RadixToastProvider, 
  ToastViewport, 
  Toast, 
  ToastTitle, 
  ToastDescription, 
  ToastClose 
} from '@/components/ui/toast';
import { useToast } from '@/hooks/useToast';
import { ToastProvider as ContextProvider } from '@/contexts/ToastContext';

/**
 * UI component that renders toasts from the toast context
 */
export function Toaster() {
  const { toasts } = useToast();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Prevent hydration errors by only rendering on the client
  if (!isMounted) {
    return null;
  }

  return (
    <RadixToastProvider>
      {toasts.map(function ({
        id,
        title,
        description,
        action,
        variant,
        ...props
      }) {
        return (
          <Toast
            key={id}
            variant={variant}
            {...props}
          >
            <div className="grid gap-1">
              {title && <ToastTitle>{title}</ToastTitle>}
              {description && (
                <ToastDescription>{description}</ToastDescription>
              )}
            </div>
            {action}
            <ToastClose />
          </Toast>
        );
      })}
      <ToastViewport />
    </RadixToastProvider>
  );
}

/**
 * Provider component that wraps the application with the toast context
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  return (
    <ContextProvider>
      {children}
      <Toaster />
    </ContextProvider>
  );
} 