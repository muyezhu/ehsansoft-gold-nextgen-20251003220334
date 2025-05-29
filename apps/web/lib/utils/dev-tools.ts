/**
 * Developer Tools Utilities
 * 
 * This module provides tools and utilities for development and debugging.
 * These utilities are only available in development mode and help with
 * monitoring component render performance, tracking state changes,
 * and debugging application behavior.
 */

import * as React from 'react';

/**
 * Initialize developer tools
 */
export function initDevTools(): void {
  if (process.env.NODE_ENV !== 'development') {
    return;
  }
  
  console.log('%c🔧 MelliGold DevTools Initialized', 'color: #3b82f6; font-weight: bold; font-size: 12px;');
  
  // Track component renders
  const originalError = console.error;
  console.error = function (...args) {
    // Silence React DevTools connection error in dev
    if (args[0] && typeof args[0] === 'string' && args[0].includes('React DevTools')) {
      return;
    }
    
    // Forward all other errors
    originalError.apply(console, args);
  };
  
  // Initialize render tracking
  if (typeof window !== 'undefined') {
    window.__MELLIGOLD_DEV__ = {
      renderCounts: {},
      slowComponents: [],
      recentErrors: [],
      logRender: (componentName: string, duration: number) => {
        if (!window.__MELLIGOLD_DEV__) return;
        const devTools = window.__MELLIGOLD_DEV__;
        
        // Track render count
        devTools.renderCounts[componentName] = (devTools.renderCounts[componentName] || 0) + 1;
        
        // Track slow renders (over 16ms)
        if (duration > 16) {
          devTools.slowComponents.push({
            component: componentName,
            duration,
            timestamp: Date.now(),
          });
          
          // Keep only the last 50 slow components
          if (devTools.slowComponents.length > 50) {
            devTools.slowComponents.shift();
          }
          
          // Log slow renders
          console.warn(
            `%c🐢 Slow render: ${componentName} (${duration.toFixed(2)}ms)`,
            'color: #f59e0b; font-weight: bold;'
          );
        }
      },
      trackError: (error: any, componentName?: string) => {
        if (!window.__MELLIGOLD_DEV__) return;
        const devTools = window.__MELLIGOLD_DEV__;
        
        // Track error
        devTools.recentErrors.push({
          error,
          componentName,
          timestamp: Date.now(),
        });
        
        // Keep only the last 20 errors
        if (devTools.recentErrors.length > 20) {
          devTools.recentErrors.shift();
        }
      },
      clearRenderStats: () => {
        if (!window.__MELLIGOLD_DEV__) return;
        const devTools = window.__MELLIGOLD_DEV__;
        devTools.renderCounts = {};
        devTools.slowComponents = [];
        console.log('%c🧹 Render stats cleared', 'color: #10b981; font-weight: bold;');
      },
      getComponentStats: () => {
        if (!window.__MELLIGOLD_DEV__) {
          return { renderCounts: {}, slowComponents: [] };
        }
        const devTools = window.__MELLIGOLD_DEV__;
        
        // Sort components by render count
        const sortedComponents = Object.entries(devTools.renderCounts)
          .sort(([, countA], [, countB]) => (countB as number) - (countA as number))
          .slice(0, 20);
        
        // Log component stats
        console.log('%c🔍 Top 20 Component Render Counts:', 'color: #3b82f6; font-weight: bold;');
        console.table(
          sortedComponents.reduce((acc, [component, count]) => {
            acc[component] = { renders: count };
            return acc;
          }, {} as Record<string, { renders: number }>)
        );
        
        // Log slow components
        if (devTools.slowComponents.length > 0) {
          console.log('%c🐌 Recent Slow Components:', 'color: #f59e0b; font-weight: bold;');
          console.table(
            devTools.slowComponents.map(({ component, duration, timestamp }) => ({
              component,
              duration: `${duration.toFixed(2)}ms`,
              time: new Date(timestamp).toLocaleTimeString(),
            }))
          );
        }
        
        return {
          renderCounts: devTools.renderCounts,
          slowComponents: devTools.slowComponents,
        };
      },
    };
  }
}

/**
 * High-Order Component to track render performance
 * @param Component The component to track
 * @param options Tracking options
 */
export function withRenderTracking<P extends object>(
  Component: React.ComponentType<P>,
  options: { name?: string } = {}
): React.ComponentType<P> {
  if (process.env.NODE_ENV !== 'development' || typeof window === 'undefined') {
    return Component;
  }
  
  const componentName = options.name || Component.displayName || Component.name || 'Unknown';
  
  // Create a wrapped component that tracks render time
  const WrappedComponent = (props: P): React.ReactElement => {
    const startTime = performance.now();
    
    // Use React's useEffect cleanup to measure render duration
    React.useEffect(() => {
      const endTime = performance.now();
      const duration = endTime - startTime;
      
      if (window.__MELLIGOLD_DEV__?.logRender) {
        window.__MELLIGOLD_DEV__.logRender(componentName, duration);
      }
    });
    
    try {
      return React.createElement(Component, props);
    } catch (error) {
      if (window.__MELLIGOLD_DEV__?.trackError) {
        window.__MELLIGOLD_DEV__.trackError(error, componentName);
      }
      throw error;
    }
  };
  
  // Copy display name for dev tools
  WrappedComponent.displayName = `WithTracking(${componentName})`;
  
  return WrappedComponent;
}

/**
 * Expose developer tools to the global window object
 * for easy console access
 */
export function exposeDevTools(): void {
  if (process.env.NODE_ENV !== 'development' || typeof window === 'undefined') {
    return;
  }
  
  // Expose tools on window for easy console access
  (window as any).MelliGoldDevTools = {
    getComponentStats: () => {
      if (window.__MELLIGOLD_DEV__?.getComponentStats) {
        return window.__MELLIGOLD_DEV__.getComponentStats();
      }
      return null;
    },
    clearRenderStats: () => {
      if (window.__MELLIGOLD_DEV__?.clearRenderStats) {
        window.__MELLIGOLD_DEV__.clearRenderStats();
      }
    },
    analyze: () => {
      console.log('%c🔬 MelliGold Performance Analysis', 'color: #3b82f6; font-weight: bold; font-size: 14px;');
      
      // Show component render stats
      (window as any).MelliGoldDevTools.getComponentStats();
      
      // Show React key warnings
      console.log('\n%c🔑 React Key Issues:', 'color: #ef4444; font-weight: bold;');
      const keyWarnings = document.querySelectorAll('[data-reactroot] [data-key-warning]');
      console.log(`Found ${keyWarnings.length} elements with potential key issues`);
      
      // Show large DOM warnings
      console.log('\n%c🌲 DOM Size Analysis:', 'color: #10b981; font-weight: bold;');
      const domSize = document.querySelectorAll('*').length;
      console.log(`Total DOM elements: ${domSize}`);
      if (domSize > 1500) {
        console.warn(`⚠️ Large DOM size (${domSize} elements) may cause performance issues`);
      }
      
      return {
        domSize,
        keyWarningCount: keyWarnings.length,
        ...(window.__MELLIGOLD_DEV__ || {}),
      };
    },
    help: () => {
      console.log('%c📖 MelliGold DevTools Help', 'color: #3b82f6; font-weight: bold; font-size: 14px;');
      console.log(
        '%cAvailable commands:',
        'font-weight: bold;',
        '\n- MelliGoldDevTools.analyze(): Analyze performance and show stats',
        '\n- MelliGoldDevTools.getComponentStats(): Show component render counts',
        '\n- MelliGoldDevTools.clearRenderStats(): Clear render statistics',
        '\n- MelliGoldDevTools.help(): Show this help message'
      );
    },
  };
  
  // Log available commands
  console.log(
    '%c🛠️ MelliGold DevTools available in console. Try MelliGoldDevTools.help()',
    'color: #10b981; font-weight: bold;'
  );
}

// Add global typings
declare global {
  interface Window {
    __MELLIGOLD_DEV__?: {
      renderCounts: Record<string, number>;
      slowComponents: Array<{
        component: string;
        duration: number;
        timestamp: number;
      }>;
      recentErrors: Array<{
        error: any;
        componentName?: string;
        timestamp: number;
      }>;
      logRender: (componentName: string, duration: number) => void;
      trackError: (error: any, componentName?: string) => void;
      clearRenderStats: () => void;
      getComponentStats: () => {
        renderCounts: Record<string, number>;
        slowComponents: Array<{
          component: string;
          duration: number;
          timestamp: number;
        }>;
      };
    };
  }
} 