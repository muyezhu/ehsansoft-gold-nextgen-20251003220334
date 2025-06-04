"use client";

import React, { useEffect, useState, createContext, useContext } from 'react';
import { useLiveAnnouncer } from './live-announcer';

interface KeyboardNavigationContextType {
  isKeyboardUser: boolean;
}

const KeyboardNavigationContext = createContext<KeyboardNavigationContextType>({
  isKeyboardUser: false,
});

/**
 * Hook to check if the current user is navigating with a keyboard
 * Useful for conditionally applying focus styles or behaviors
 */
export function useKeyboardNavigation() {
  return useContext(KeyboardNavigationContext);
}

interface KeyboardNavigationProps {
  children: React.ReactNode;
}

/**
 * KeyboardNavigation component
 * 
 * This component detects when users are navigating with a keyboard
 * and adds a CSS class to the document body to enhance focus indicators.
 * 
 * It also provides a context that components can use to determine
 * if the user is currently navigating with a keyboard.
 * 
 * Features:
 * - Adds a 'keyboard-user' class to the body when keyboard navigation is detected
 * - Provides a context to check keyboard navigation state
 * - Only shows focus indicators for keyboard users, not mouse users
 */
export function KeyboardNavigation({ children }: KeyboardNavigationProps) {
  const [isKeyboardUser, setIsKeyboardUser] = useState(false);
  const { announce } = useLiveAnnouncer();
  
  // Add keyboard navigation detection
  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    
    // Function to handle keyboard navigation
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only track Tab key for keyboard navigation detection
      if (e.key === 'Tab') {
        setIsKeyboardUser(true);
        document.body.classList.add('keyboard-user');
        document.body.setAttribute('data-keyboard-user', 'true');
        announce?.('Keyboard navigation enabled', 'polite');
      }
    };
    
    // Function to handle mouse navigation
    const handleMouseDown = () => {
      setIsKeyboardUser(false);
      document.body.classList.remove('keyboard-user');
      document.body.setAttribute('data-keyboard-user', 'false');
      announce?.('Keyboard navigation disabled', 'polite');
    };
    
    // Add event listeners
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleMouseDown);
    
    // Check for prefers-reduced-motion
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      document.body.classList.add('reduce-motion');
    }
    
    // Cleanup event listeners
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleMouseDown);
    };
  }, []);
  
  // Add accessibility styles
  useEffect(() => {
    if (typeof document === 'undefined') return;
    
    // Create style element
    const styleElement = document.createElement('style');
    styleElement.setAttribute('id', 'keyboard-navigation-styles');
    
    // Add accessibility styles
    styleElement.textContent = `
      /* Hide focus styles for non-keyboard users */
      body:not(.keyboard-user) *:focus {
        outline: none !important;
      }
      
      /* Enhanced focus styles for keyboard users */
      body.keyboard-user *:focus {
        outline: 2px solid var(--ring) !important;
        outline-offset: 2px !important;
      }
      
      /* Reduce motion for users who prefer reduced motion */
      body.reduce-motion * {
        transition-duration: 0.001ms !important;
        animation-duration: 0.001ms !important;
      }
    `;
    
    // Add to document head
    document.head.appendChild(styleElement);
    
    // Cleanup
    return () => {
      const existingStyle = document.getElementById('keyboard-navigation-styles');
      if (existingStyle) {
        document.head.removeChild(existingStyle);
      }
    };
  }, []);
  
  return (
    <KeyboardNavigationContext.Provider value={{ isKeyboardUser }}>
      {children}
    </KeyboardNavigationContext.Provider>
  );
} 