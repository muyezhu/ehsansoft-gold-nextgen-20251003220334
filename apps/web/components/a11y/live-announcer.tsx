"use client";

import React, { useEffect, useState } from "react";

/**
 * Message types for different announcement priorities
 */
type AnnouncementType = "polite" | "assertive";

/**
 * Interface for the LiveAnnouncer message
 */
export interface Announcement {
  message: string;
  type?: AnnouncementType;
  timeout?: number;
  key?: string;
}

/**
 * Context for the LiveAnnouncer to be used across the application
 */
export const LiveAnnouncerContext = React.createContext<{
  announce: (message: string, type?: AnnouncementType, timeout?: number) => void;
}>({
  announce: () => {},
});

/**
 * Hook to use the LiveAnnouncer in components
 */
export function useLiveAnnouncer() {
  return React.useContext(LiveAnnouncerContext);
}

/**
 * LiveAnnouncer component - announces content changes to screen readers
 * 
 * This component provides a way to announce dynamic changes to screen
 * reader users. It ensures that content updates are communicated properly
 * without interrupting the user's workflow.
 */
export function LiveAnnouncer({
  children,
}: {
  children: React.ReactNode;
}) {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  
  const announce = (
    message: string, 
    type: AnnouncementType = "polite", 
    timeout: number = 5000
  ) => {
    // Create a unique key for this announcement
    const key = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    
    // Add the announcement to the queue
    setAnnouncements((prevAnnouncements) => [
      ...prevAnnouncements,
      { message, type, timeout, key },
    ]);
    
    // Remove the announcement after the timeout
    setTimeout(() => {
      setAnnouncements((prevAnnouncements) =>
        prevAnnouncements.filter((a) => a.key !== key)
      );
    }, timeout);
  };

  return (
    <LiveAnnouncerContext.Provider value={{ announce }}>
      {children}
      {/* Visually hidden announcement regions */}
      <div 
        aria-live="polite" 
        aria-atomic="true" 
        className="sr-only"
      >
        {announcements
          .filter((a) => a.type === "polite")
          .map((a) => (
            <div key={a.key}>{a.message}</div>
          ))}
      </div>
      <div 
        aria-live="assertive" 
        aria-atomic="true" 
        className="sr-only"
      >
        {announcements
          .filter((a) => a.type === "assertive")
          .map((a) => (
            <div key={a.key}>{a.message}</div>
          ))}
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