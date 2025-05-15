"use client";

import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useFocusTrap, AccessibleIcon, LiveRegion } from './AccessibilityUtils';

interface A11yDialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  initialFocusRef?: React.RefObject<HTMLElement>;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
}

export function A11yDialog({
  isOpen,
  onClose,
  title,
  description,
  children,
  className = '',
  initialFocusRef,
  size = 'md'
}: A11yDialogProps) {
  const [announcement, setAnnouncement] = useState('');
  const containerRef = useFocusTrap(isOpen);
  const dialogRef = useRef<HTMLDivElement>(null);
  
  // Size classes
  const sizeClasses = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    full: 'max-w-full mx-4'
  };
  
  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);
  
  // Set focus on mount
  useEffect(() => {
    if (isOpen) {
      // Set focus after a slight delay to ensure the dialog is visible
      setTimeout(() => {
        if (initialFocusRef && initialFocusRef.current) {
          initialFocusRef.current.focus();
        } else if (dialogRef.current) {
          // If no initialFocusRef is provided, focus the dialog itself
          dialogRef.current.focus();
        }
      }, 100);
      
      setAnnouncement(`Dialog opened: ${title}`);
      
      // Prevent body scrolling
      document.body.style.overflow = 'hidden';
    } else {
      // Restore body scrolling
      document.body.style.overflow = '';
    }
    
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen, title, initialFocusRef]);
  
  if (!isOpen) {
    return null;
  }
  
  return (
    <>
      <LiveRegion>{announcement}</LiveRegion>
      
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/50 z-50 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      
      {/* Dialog */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        aria-describedby={description ? "dialog-description" : undefined}
        className={`fixed inset-0 z-50 flex items-center justify-center ${className}`}
        onClick={(e) => {
          // Only close if clicking outside the dialog
          if (e.target === e.currentTarget) {
            onClose();
          }
        }}
      >
        <div 
          ref={containerRef}
          className={`bg-background rounded-lg shadow-lg w-full ${sizeClasses[size]} relative p-6 max-h-[90vh] overflow-hidden flex flex-col`}
          tabIndex={-1}
        >
          {/* Header */}
          <div className="flex justify-between items-center mb-4 border-b pb-3">
            <div>
              <h2 id="dialog-title" className="text-xl font-semibold">
                {title}
              </h2>
              
              {description && (
                <p id="dialog-description" className="text-sm text-muted-foreground mt-1">
                  {description}
                </p>
              )}
            </div>
            
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-1.5 hover:bg-muted transition-colors"
              aria-label="Close dialog"
            >
              <AccessibleIcon icon={X} label="Close" className="h-4 w-4" />
            </button>
          </div>
          
          {/* Body */}
          <div className="overflow-y-auto flex-1 pr-1" ref={dialogRef}>
            {children}
          </div>
        </div>
      </div>
    </>
  );
}

export default A11yDialog; 