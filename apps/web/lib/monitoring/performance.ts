/**
 * Performance Monitoring
 * 
 * This module provides utilities for monitoring and tracking performance metrics,
 * including Core Web Vitals and custom application metrics.
 */

import { metrics } from './metrics';

// Define performance metric types
export type PerformanceMetricName = 
  | 'fcp' // First Contentful Paint
  | 'lcp' // Largest Contentful Paint
  | 'cls' // Cumulative Layout Shift
  | 'fid' // First Input Delay
  | 'ttfb' // Time to First Byte
  | 'navigation' // Navigation timing
  | 'resource' // Resource timing
  | 'custom'; // Custom metrics

// Types for performance metrics
interface PerformanceMetric {
  name: string;
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
  delta?: number;
  id?: string;
}

// Store metrics for analysis
let collectedMetrics: Record<string, PerformanceMetric> = {};

/**
 * Initialize performance monitoring
 */
export function initPerformanceMonitoring(): void {
  if (typeof window === 'undefined') return;
  
  // Set up Web Vitals monitoring
  import('web-vitals').then(({ onCLS, onFID, onLCP, onTTFB, onINP }) => {
    // Core Web Vitals
    onCLS(metric => reportWebVital('CLS', metric));
    onFID(metric => reportWebVital('FID', metric));
    onLCP(metric => reportWebVital('LCP', metric));
    onTTFB(metric => reportWebVital('TTFB', metric));
    onINP(metric => reportWebVital('INP', metric));
  }).catch(err => {
    console.error('Failed to load web-vitals:', err);
  });
  
  // Track page transitions for SPA metrics
  const originalPushState = history.pushState;
  history.pushState = function(state, title, url) {
    // Call the original function
    originalPushState.apply(this, [state, title, url]);
    
    // Start a new page view
    startPageView(url?.toString() || window.location.pathname);
  };
  
  // Start tracking for initial page load
  startPageView(window.location.pathname);
  
  // Track resource loading performance
  observeResourceTiming();
  
  // Track long tasks
  observeLongTasks();
  
  // Track memory usage
  if (performance.memory) {
    setInterval(trackMemoryUsage, 10000); // Every 10 seconds
  }
}

/**
 * Report a Web Vital metric
 */
function reportWebVital(name: string, metric: { value: number; delta: number; id: string }): void {
  // Get rating based on value
  let rating: 'good' | 'needs-improvement' | 'poor' = 'good';
  
  // Thresholds based on Google's Core Web Vitals
  switch (name) {
    case 'CLS':
      rating = metric.value <= 0.1 ? 'good' : metric.value <= 0.25 ? 'needs-improvement' : 'poor';
      break;
    case 'FID':
      rating = metric.value <= 100 ? 'good' : metric.value <= 300 ? 'needs-improvement' : 'poor';
      break;
    case 'LCP':
      rating = metric.value <= 2500 ? 'good' : metric.value <= 4000 ? 'needs-improvement' : 'poor';
      break;
    case 'TTFB':
      rating = metric.value <= 800 ? 'good' : metric.value <= 1800 ? 'needs-improvement' : 'poor';
      break;
    case 'INP':
      rating = metric.value <= 200 ? 'good' : metric.value <= 500 ? 'needs-improvement' : 'poor';
      break;
  }
  
  // Store the metric
  collectedMetrics[name] = {
    name,
    value: metric.value,
    delta: metric.delta,
    id: metric.id,
    rating,
  };
  
  // Log in development
  if (process.env.NODE_ENV === 'development') {
    console.log(`📊 ${name}: ${metric.value.toFixed(2)} (${rating})`);
  }
  
  // Send to analytics in production
  if (process.env.NODE_ENV === 'production') {
    // Send to analytics service - disabled for now
    // analyticsTracker('web-vital', { name, value: metric.value, rating });
  }
}

/**
 * Start tracking performance for a new page view
 */
function startPageView(path: string): void {
  // Reset metrics collection
  collectedMetrics = {};
  
  // Mark the navigation start
  performance.mark('page-navigation-start');
  
  // We'll wait for LCP to consider the page loaded
  const onLoaded = () => {
    // Mark the page as loaded
    performance.mark('page-fully-loaded');
    
    // Measure time to fully load
    try {
      performance.measure('page-load-time', 'page-navigation-start', 'page-fully-loaded');
      
      const pageLoadMeasure = performance.getEntriesByName('page-load-time')[0];
      if (pageLoadMeasure) {
        const loadTime = pageLoadMeasure.duration;
        
        // Store the metric
        collectedMetrics['PageLoadTime'] = {
          name: 'PageLoadTime',
          value: loadTime,
          rating: loadTime < 3000 ? 'good' : loadTime < 5000 ? 'needs-improvement' : 'poor',
        };
        
        // Log in development
        if (process.env.NODE_ENV === 'development') {
          console.log(`📊 Page Load Time: ${loadTime.toFixed(2)}ms`);
        }
      }
    } catch (e) {
      console.error('Error measuring page load time:', e);
    }
  };
  
  // Set up a listener for LCP to consider the page loaded
  let lcpObserved = false;
  import('web-vitals').then(({ onLCP }) => {
    onLCP(metric => {
      if (!lcpObserved) {
        lcpObserved = true;
        onLoaded();
      }
    });
  }).catch(() => {
    // If web-vitals fails, fall back to load event
    window.addEventListener('load', onLoaded, { once: true });
  });
  
  // Fallback if LCP never fires
  setTimeout(() => {
    if (!lcpObserved) {
      onLoaded();
    }
  }, 10000); // 10 second timeout
}

/**
 * Observe resource timing for script and CSS loading performance
 */
function observeResourceTiming(): void {
  // Create a PerformanceObserver to monitor resource loading
  const resourceObserver = new PerformanceObserver((list) => {
    const entries = list.getEntries();
    
    // Group resources by type
    const resources: Record<string, { count: number, totalSize: number, totalTime: number }> = {};
    
    entries.forEach((entry) => {
      if (entry.entryType === 'resource') {
        const resourceEntry = entry as PerformanceResourceTiming;
        const fileType = getResourceType(resourceEntry.name);
        
        if (!resources[fileType]) {
          resources[fileType] = { count: 0, totalSize: 0, totalTime: 0 };
        }
        
        resources[fileType].count++;
        resources[fileType].totalTime += resourceEntry.duration;
        
        // Try to get resource size
        if (resourceEntry.transferSize) {
          resources[fileType].totalSize += resourceEntry.transferSize;
        }
      }
    });
    
    // Store metrics for key resource types
    for (const [type, data] of Object.entries(resources)) {
      if (data.count > 0) {
        const avgTime = data.totalTime / data.count;
        collectedMetrics[`Resource-${type}-LoadTime`] = {
          name: `Resource-${type}-LoadTime`,
          value: avgTime,
          rating: avgTime < 200 ? 'good' : avgTime < 1000 ? 'needs-improvement' : 'poor',
        };
        
        // Log in development
        if (process.env.NODE_ENV === 'development' && type !== 'other') {
          console.log(
            `📊 ${type} resources: ${data.count} files, ` +
            `${(data.totalSize / 1024).toFixed(1)} KB, ` +
            `avg ${avgTime.toFixed(0)}ms`
          );
        }
      }
    }
  });
  
  // Start observing resource timing entries
  resourceObserver.observe({ entryTypes: ['resource'] });
}

/**
 * Get resource type from URL
 */
function getResourceType(url: string): string {
  if (url.endsWith('.js') || url.endsWith('.mjs') || url.includes('chunk')) {
    return 'js';
  } else if (url.endsWith('.css')) {
    return 'css';
  } else if (url.endsWith('.woff') || url.endsWith('.woff2') || url.endsWith('.ttf')) {
    return 'font';
  } else if (['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg'].some(ext => url.endsWith(ext))) {
    return 'image';
  } else if (url.includes('/api/') || url.includes('graphql')) {
    return 'api';
  }
  return 'other';
}

/**
 * Observe long tasks for tracking performance issues
 */
function observeLongTasks(): void {
  // Ensure the Long Tasks API is available
  if ('PerformanceObserver' in window && 'PerformanceLongTaskTiming' in window) {
    let longTasksCount = 0;
    let totalBlockingTime = 0;
    
    const longTaskObserver = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      
      entries.forEach((entry) => {
        longTasksCount++;
        
        // Long tasks are those that block the main thread for more than 50ms
        // We calculate Total Blocking Time (TBT) as the time above that threshold
        const blockingTime = entry.duration - 50;
        if (blockingTime > 0) {
          totalBlockingTime += blockingTime;
        }
        
        // Log long tasks in development
        if (process.env.NODE_ENV === 'development' && entry.duration > 100) {
          console.warn(`🔥 Long Task: ${entry.duration.toFixed(1)}ms`);
        }
      });
      
      // Update metrics
      collectedMetrics['LongTasksCount'] = {
        name: 'LongTasksCount',
        value: longTasksCount,
        rating: longTasksCount < 5 ? 'good' : longTasksCount < 15 ? 'needs-improvement' : 'poor',
      };
      
      collectedMetrics['TotalBlockingTime'] = {
        name: 'TotalBlockingTime',
        value: totalBlockingTime,
        rating: totalBlockingTime < 200 ? 'good' : totalBlockingTime < 600 ? 'needs-improvement' : 'poor',
      };
    });
    
    // Start observing long tasks
    longTaskObserver.observe({ entryTypes: ['longtask'] });
  }
}

/**
 * Track memory usage
 */
function trackMemoryUsage(): void {
  if (!performance.memory) return;
  
  const memory = (performance as any).memory;
  const usedJSHeapSize = memory.usedJSHeapSize;
  const jsHeapSizeLimit = memory.jsHeapSizeLimit;
  
  // Calculate memory usage as a percentage
  const memoryUsagePercent = (usedJSHeapSize / jsHeapSizeLimit) * 100;
  
  // Store the metric
  collectedMetrics['MemoryUsage'] = {
    name: 'MemoryUsage',
    value: memoryUsagePercent,
    rating: memoryUsagePercent < 60 ? 'good' : memoryUsagePercent < 80 ? 'needs-improvement' : 'poor',
  };
  
  // Log in development
  if (process.env.NODE_ENV === 'development') {
    console.log(
      `📊 Memory: ${(usedJSHeapSize / (1024 * 1024)).toFixed(1)}MB / ` +
      `${(jsHeapSizeLimit / (1024 * 1024)).toFixed(1)}MB (${memoryUsagePercent.toFixed(1)}%)`
    );
  }
}

/**
 * Get all collected performance metrics
 */
export function getPerformanceMetrics(): Record<string, PerformanceMetric> {
  return { ...collectedMetrics };
}

/**
 * Clear collected performance metrics
 */
export function clearPerformanceMetrics(): void {
  collectedMetrics = {};
}

/**
 * Track a custom metric
 */
export function trackCustomMetric(name: string, value: number, options: {
  rating?: 'good' | 'needs-improvement' | 'poor';
  id?: string;
} = {}): void {
  collectedMetrics[name] = {
    name,
    value,
    rating: options.rating || 'good',
    id: options.id,
  };
  
  // Log in development
  if (process.env.NODE_ENV === 'development') {
    console.log(`📊 Custom Metric - ${name}: ${value}`);
  }
}

/**
 * Measure the execution time of a function
 */
export function measureExecutionTime<T>(
  fn: () => T,
  metricName: string
): T {
  const start = performance.now();
  const result = fn();
  const duration = performance.now() - start;
  
  // Record the metric
  metrics.recordPerformance(metricName, duration);
  
  return result;
}

/**
 * Measure the execution time of an async function
 */
export async function measureAsyncExecutionTime<T>(
  fn: () => Promise<T>,
  metricName: string
): Promise<T> {
  const start = performance.now();
  try {
    const result = await fn();
    const duration = performance.now() - start;
    
    // Record the metric
    metrics.recordPerformance(metricName, duration);
    
    return result;
  } catch (error) {
    const duration = performance.now() - start;
    
    // Still record the metric even if there was an error
    metrics.recordPerformance(`${metricName}_error`, duration);
    
    throw error;
  }
}

/**
 * Create a performance marker for custom measurements
 */
export function markPerformance(name: string): void {
  if (typeof performance !== 'undefined' && typeof performance.mark === 'function') {
    performance.mark(name);
  }
}

/**
 * Measure time between two performance marks
 */
export function measurePerformance(startMark: string, endMark: string, metricName: string): number | null {
  if (typeof performance === 'undefined' || typeof performance.measure !== 'function') {
    return null;
  }
  
  try {
    // Create the measurement
    const measureName = `${startMark}_to_${endMark}`;
    performance.measure(measureName, startMark, endMark);
    
    // Get the measurement value
    const entries = performance.getEntriesByName(measureName);
    if (entries.length === 0) {
      return null;
    }
    
    const duration = entries[0].duration;
    
    // Record the metric
    metrics.recordPerformance(metricName, duration);
    
    // Clean up to avoid memory leaks
    performance.clearMarks(startMark);
    performance.clearMarks(endMark);
    performance.clearMeasures(measureName);
    
    return duration;
  } catch (error) {
    console.error('Error measuring performance:', error);
    return null;
  }
}

/**
 * Track navigation performance
 * Call this function when a page loads to capture navigation timing metrics
 */
export function trackPageLoadPerformance(): void {
  if (typeof window === 'undefined' || !window.performance || !window.performance.timing) {
    return;
  }
  
  // Use setTimeout to ensure all metrics are available
  setTimeout(() => {
    const timing = performance.timing;
    
    // Calculate key metrics
    const dns = timing.domainLookupEnd - timing.domainLookupStart;
    const tcp = timing.connectEnd - timing.connectStart;
    const ttfb = timing.responseStart - timing.requestStart;
    const download = timing.responseEnd - timing.responseStart;
    const domInteractive = timing.domInteractive - timing.navigationStart;
    const domComplete = timing.domComplete - timing.navigationStart;
    const load = timing.loadEventEnd - timing.navigationStart;
    
    // Record all metrics
    metrics.recordPerformance('dns_time', dns);
    metrics.recordPerformance('tcp_time', tcp);
    metrics.recordPerformance('ttfb', ttfb);
    metrics.recordPerformance('download_time', download);
    metrics.recordPerformance('dom_interactive', domInteractive);
    metrics.recordPerformance('dom_complete', domComplete);
    metrics.recordPerformance('load_time', load);
    
    // Get the current path
    const path = window.location.pathname;
    
    // Record for each page separately to track slow pages
    metrics.recordPerformance('page_load_time', load, { path });
  }, 0);
}