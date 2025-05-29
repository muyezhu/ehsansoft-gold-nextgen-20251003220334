/**
 * Development Tools for Monitoring
 * 
 * This module provides developer utilities for performance profiling and monitoring
 * of React components. It's designed to be used only in development mode.
 */

import { useEffect, useRef } from 'react';

// Track render times for components
interface RenderMetrics {
  componentName: string;
  renders: number;
  totalRenderTime: number;
  lastRenderTime: number;
  maxRenderTime: number;
  renderTimestamps: number[];
}

// Global store for component render metrics
const componentMetrics: Record<string, RenderMetrics> = {};

/**
 * Hook to profile component rendering performance
 * @param componentName Name of the component to profile
 * @param shouldLog Whether to log render information to console
 */
export function useRenderProfiler(componentName: string, shouldLog = false) {
  // Only run in development
  if (process.env.NODE_ENV !== 'development') {
    return;
  }

  const renderStartTime = useRef(performance.now());
  
  // Initialize or retrieve the component's metrics
  if (!componentMetrics[componentName]) {
    componentMetrics[componentName] = {
      componentName,
      renders: 0,
      totalRenderTime: 0,
      lastRenderTime: 0,
      maxRenderTime: 0,
      renderTimestamps: [],
    };
  }
  
  // Track render start time
  useEffect(() => {
    renderStartTime.current = performance.now();
  });
  
  // Calculate render time when component has rendered
  useEffect(() => {
    const endTime = performance.now();
    const renderTime = endTime - renderStartTime.current;
    
    const metrics = componentMetrics[componentName];
    metrics.renders++;
    metrics.totalRenderTime += renderTime;
    metrics.lastRenderTime = renderTime;
    metrics.maxRenderTime = Math.max(metrics.maxRenderTime, renderTime);
    metrics.renderTimestamps.push(endTime);
    
    // Detect frequent re-renders (more than 3 renders in 1 second)
    const recentRenders = metrics.renderTimestamps.filter(
      timestamp => endTime - timestamp < 1000
    ).length;
    
    if (shouldLog || recentRenders > 3) {
      console.log(
        `%c[Render Profiler] ${componentName}`,
        'color: #6366f1; font-weight: bold;',
        `\nRender #${metrics.renders} took ${renderTime.toFixed(2)}ms`,
        `\nAvg: ${(metrics.totalRenderTime / metrics.renders).toFixed(2)}ms`,
        `\nMax: ${metrics.maxRenderTime.toFixed(2)}ms`,
        recentRenders > 3 ? `\n⚠️ Frequent re-renders detected! (${recentRenders} in 1s)` : ''
      );
    }
    
    // Keep only the last 20 timestamps to avoid memory growth
    if (metrics.renderTimestamps.length > 20) {
      metrics.renderTimestamps = metrics.renderTimestamps.slice(-20);
    }
  });
}

/**
 * Get all collected component metrics
 */
export function getAllComponentMetrics(): Record<string, RenderMetrics> {
  return { ...componentMetrics };
}

/**
 * Clear all component metrics
 */
export function clearComponentMetrics(): void {
  Object.keys(componentMetrics).forEach(key => {
    delete componentMetrics[key];
  });
}

/**
 * Debug component props changes
 * @param componentName Name of the component
 * @param props Current props object
 */
export function usePropsChangeDebugger(componentName: string, props: Record<string, any>) {
  const prevPropsRef = useRef<Record<string, any>>({});
  
  useEffect(() => {
    // Only run in development
    if (process.env.NODE_ENV !== 'development') {
      return;
    }
    
    const prevProps = prevPropsRef.current;
    
    // Find which props have changed
    const changedProps: Record<string, { from: any, to: any }> = {};
    
    // Check for changed props
    Object.keys(props).forEach(key => {
      if (props[key] !== prevProps[key]) {
        changedProps[key] = {
          from: prevProps[key],
          to: props[key]
        };
      }
    });
    
    // Check for removed props
    Object.keys(prevProps).forEach(key => {
      if (!(key in props)) {
        changedProps[key] = {
          from: prevProps[key],
          to: undefined
        };
      }
    });
    
    if (Object.keys(changedProps).length > 0) {
      console.log(
        `%c[Props Changed] ${componentName}`,
        'color: #8b5cf6; font-weight: bold;',
        changedProps
      );
    }
    
    // Update previous props
    prevPropsRef.current = { ...props };
  });
}

/**
 * Monitor memory usage in development
 * @param intervalMs How often to check memory (default: 10000ms)
 */
export function useMemoryMonitor(intervalMs = 10000) {
  useEffect(() => {
    // Only run in development and if performance.memory is available
    if (
      process.env.NODE_ENV !== 'development' || 
      !(performance as any).memory
    ) {
      return;
    }
    
    const memoryMonitor = setInterval(() => {
      const { totalJSHeapSize, usedJSHeapSize, jsHeapSizeLimit } = (performance as any).memory;
      
      const totalMB = (totalJSHeapSize / 1048576).toFixed(2);
      const usedMB = (usedJSHeapSize / 1048576).toFixed(2);
      const limitMB = (jsHeapSizeLimit / 1048576).toFixed(2);
      
      const usagePercentage = ((usedJSHeapSize / jsHeapSizeLimit) * 100).toFixed(1);
      
      let color = '#10b981'; // Green for normal usage
      if (usedJSHeapSize > jsHeapSizeLimit * 0.7) {
        color = '#f59e0b'; // Yellow for warning
      }
      if (usedJSHeapSize > jsHeapSizeLimit * 0.9) {
        color = '#ef4444'; // Red for danger
      }
      
      console.log(
        `%c[Memory Usage] ${usagePercentage}%`,
        `color: ${color}; font-weight: bold;`,
        `\nUsed: ${usedMB}MB / Limit: ${limitMB}MB`
      );
      
      // Warn if memory usage is high
      if (usedJSHeapSize > jsHeapSizeLimit * 0.9) {
        console.warn(
          '⚠️ Memory usage is very high! Consider checking for memory leaks.'
        );
      }
    }, intervalMs);
    
    return () => clearInterval(memoryMonitor);
  }, [intervalMs]);
}

/**
 * Development utility to measure time between events
 */
export const DevTimer = {
  timers: {} as Record<string, number>,
  
  /**
   * Start a named timer
   */
  start(name: string): void {
    if (process.env.NODE_ENV !== 'development') return;
    this.timers[name] = performance.now();
  },
  
  /**
   * End a timer and log the duration
   */
  end(name: string): number | null {
    if (process.env.NODE_ENV !== 'development') return null;
    
    if (!this.timers[name]) {
      console.warn(`Timer "${name}" doesn't exist`);
      return null;
    }
    
    const duration = performance.now() - this.timers[name];
    console.log(
      `%c[Timer] ${name}`,
      'color: #06b6d4; font-weight: bold;',
      `${duration.toFixed(2)}ms`
    );
    
    delete this.timers[name];
    return duration;
  }
};

/**
 * Create a component monitor component for the development environment
 */
export function createDevMonitorComponent() {
  // This will be implemented in a separate React component file
  console.log('Development monitor component should be created separately');
} 