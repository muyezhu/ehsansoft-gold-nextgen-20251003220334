"use client";

import React, { createContext, useContext, useState, useRef, useCallback } from 'react';

/**
 * Message types for different announcement priorities
 */
type AnnouncementPolitenessSetting = 'polite' | 'assertive' | 'off';

/**
 * Interface for the LiveAnnouncer message
 */
export interface Announcement {
  message: string;
  type?: AnnouncementPolitenessSetting;
  timeout?: number;
  key?: string;
}

interface LiveAnnouncerContextType {
  /**
   * Announce a message to screen readers
   * @param message - The message to announce
   * @param politeness - The politeness level (default: 'polite')
   */
  announce: (message: string, politeness?: AnnouncementPolitenessSetting) => void;
  
  /**
   * Clear all announcements
   */
  clear: () => void;
}

// Create context with default values
const LiveAnnouncerContext = createContext<LiveAnnouncerContextType>({
  announce: () => {},
  clear: () => {},
});

/**
 * Hook to use the live announcer
 * @example const { announce } = useLiveAnnouncer();
 * announce('New message received');
 */
export function useLiveAnnouncer() {
  return useContext(LiveAnnouncerContext);
}

interface LiveAnnouncerProps {
  children: React.ReactNode;
}

/**
 * LiveAnnouncer component
 * 
 * This component provides a way to make announcements to screen readers
 * using ARIA live regions. It's useful for announcing dynamic content
 * changes, form submissions, errors, and other important updates.
 * 
 * Usage:
 * 1. Wrap your app with the LiveAnnouncer component
 * 2. Use the useLiveAnnouncer hook to access the announce function
 * 
 * Example:
 * ```
 * const { announce } = useLiveAnnouncer();
 * announce('Form submitted successfully', 'polite');
 * ```
 */
export function LiveAnnouncer({ children }: LiveAnnouncerProps) {
  const [politeMessage, setPoliteMessage] = useState('');
  const [assertiveMessage, setAssertiveMessage] = useState('');
  const politeTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const assertiveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  // Clear announcements after they've been read
  const clearAnnouncements = useCallback(() => {
    setPoliteMessage('');
    setAssertiveMessage('');
  }, []);
  
  // Announce a message with the specified politeness
  const announce = useCallback((message: string, politeness: AnnouncementPolitenessSetting = 'polite') => {
    if (politeness === 'off' || !message) return;
    
    // Clear any existing timeouts
    if (politeTimeoutRef.current) {
      clearTimeout(politeTimeoutRef.current);
      politeTimeoutRef.current = null;
    }
    
    if (assertiveTimeoutRef.current) {
      clearTimeout(assertiveTimeoutRef.current);
      assertiveTimeoutRef.current = null;
    }
    
    // Set the message based on politeness level
    if (politeness === 'polite') {
      setPoliteMessage(message);
      
      // Clear the message after a delay
      politeTimeoutRef.current = setTimeout(() => {
        setPoliteMessage('');
        politeTimeoutRef.current = null;
      }, 5000);
    } else {
      setAssertiveMessage(message);
      
      // Clear the message after a delay
      assertiveTimeoutRef.current = setTimeout(() => {
        setAssertiveMessage('');
        assertiveTimeoutRef.current = null;
      }, 3000);
    }
  }, []);
  
  // Clean up timeouts on unmount
  React.useEffect(() => {
    return () => {
      if (politeTimeoutRef.current) {
        clearTimeout(politeTimeoutRef.current);
      }
      if (assertiveTimeoutRef.current) {
        clearTimeout(assertiveTimeoutRef.current);
      }
    };
  }, []);
  
  return (
    <LiveAnnouncerContext.Provider value={{ announce, clear: clearAnnouncements }}>
      {children}
      
      {/* Live regions */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
        data-live-announcer="polite"
      >
        {politeMessage}
      </div>
      
      <div
        aria-live="assertive"
        aria-atomic="true"
        className="sr-only"
        data-live-announcer="assertive"
      >
        {assertiveMessage}
      </div>
    </LiveAnnouncerContext.Provider>
  );
}

/**
 * Example usage:
 * 
 * ```tsx
 * // In _app.tsx or layout.tsx
 * <LiveAnnouncer>
 *   <App />
 * </LiveAnnouncer>
 * 
 * // In a component
 * const { announce } = useLiveAnnouncer();
 * 
 * function handleSubmit() {
 *   // Submit form...
 *   announce("Form submitted successfully", "polite");
 * }
 * ```
 */ 