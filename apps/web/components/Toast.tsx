'use client';

import React, { createContext, useContext, useState } from 'react';
import { toast as showToast } from '@/components/ui/use-toast';
import { useToast } from '@/components/ui/use-toast';
import { Toaster } from '@/components/ui/toaster';

// Define the toast variants
type ToastVariant = 'default' | 'success' | 'error' | 'warning' | 'info';

// Define the toast context type
interface ToastContextType {
  showToast: (message: string, title?: string, variant?: ToastVariant) => void;
  showSuccessToast: (message: string, title?: string) => void;
  showErrorToast: (message: string, title?: string) => void;
  showWarningToast: (message: string, title?: string) => void;
  showInfoToast: (message: string, title?: string) => void;
}

// Create the toast context
const ToastContext = createContext<ToastContextType | undefined>(undefined);

// Custom hook to use the toast context
export const useGlobalToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useGlobalToast must be used within a ToastProvider');
  }
  return context;
};

// Toast provider component
export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { toast } = useToast();

  // Function to show a toast with a variant
  const showToastWithVariant = (message: string, title?: string, variant: ToastVariant = 'default') => {
    toast({
      title: title || getDefaultTitle(variant),
      description: message,
      variant: variant === 'default' ? undefined : variant,
    });
  };

  // Helper function to get default title based on variant
  const getDefaultTitle = (variant: ToastVariant): string => {
    switch (variant) {
      case 'success':
        return 'Success';
      case 'error':
        return 'Error';
      case 'warning':
        return 'Warning';
      case 'info':
        return 'Information';
      default:
        return 'Notification';
    }
  };

  // Convenience methods for different toast types
  const showSuccessToast = (message: string, title?: string) => {
    showToastWithVariant(message, title, 'success');
  };

  const showErrorToast = (message: string, title?: string) => {
    showToastWithVariant(message, title, 'error');
  };

  const showWarningToast = (message: string, title?: string) => {
    showToastWithVariant(message, title, 'warning');
  };

  const showInfoToast = (message: string, title?: string) => {
    showToastWithVariant(message, title, 'info');
  };

  // Create the context value
  const contextValue: ToastContextType = {
    showToast: showToastWithVariant,
    showSuccessToast,
    showErrorToast,
    showWarningToast,
    showInfoToast,
  };

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      <Toaster />
    </ToastContext.Provider>
  );
};

// Default export
export default ToastProvider; 