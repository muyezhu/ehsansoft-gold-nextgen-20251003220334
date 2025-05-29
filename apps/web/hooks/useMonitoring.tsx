'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { initPerformanceMonitoring, trackCustomMetric } from '@/lib/monitoring/performance';
import { captureError } from '@/lib/monitoring/error-tracking';
import { metrics } from '@/lib/monitoring/metrics';
import { useRenderProfiler } from '@/lib/monitoring/dev-tools';

/**
 * Hook for monitoring page views and performance metrics
 */
export function usePageMonitoring() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  
  // Initialize monitoring
  useEffect(() => {
    try {
      initPerformanceMonitoring();
    } catch (error) {
      console.error('Failed to initialize performance monitoring:', error);
    }
  }, []);
  
  // Track page views
  useEffect(() => {
    // Get locale from URL or use default
    const locale = pathname?.split('/')[1]?.match(/^[a-z]{2}$/) ? pathname.split('/')[1] : 'en';
    
    // Skip tracking for API routes and static assets
    if (!pathname || pathname.startsWith('/api/') || pathname.match(/\.(js|css|png|jpg|svg|ico)$/)) {
      return;
    }
    
    // Record the page view
    metrics.recordPageView(pathname, locale);
    
    // Track page load timing
    trackCustomMetric('navigation_start', performance.now(), { path: pathname });
    
    // In development, output debug info
    if (process.env.NODE_ENV === 'development') {
      console.log(`📊 Page view: ${pathname}`);
    }
    
    // Track client-side navigation performance after page loads
    const trackPagePerformance = () => {
      // Only measure if we have navigation timing
      if (window.performance && window.performance.timing) {
        const timing = window.performance.timing;
        const navigationStart = timing.navigationStart;
        
        // Calculate various metrics
        const metrics = {
          // DNS lookup time
          dns: timing.domainLookupEnd - timing.domainLookupStart,
          // TCP connection time
          tcp: timing.connectEnd - timing.connectStart,
          // Time to first byte
          ttfb: timing.responseStart - timing.requestStart,
          // DOM processing time
          dom: timing.domComplete - timing.domLoading,
          // Total page load time
          load: timing.loadEventEnd - navigationStart,
        };
        
        // Record these metrics
        Object.entries(metrics).forEach(([name, value]) => {
          if (value > 0) {
            trackCustomMetric(`page_${name}`, value, { path: pathname });
          }
        });
      }
    };
    
    // Schedule performance tracking after the page loads
    if (document.readyState === 'complete') {
      trackPagePerformance();
    } else {
      window.addEventListener('load', trackPagePerformance, { once: true });
    }
    
    return () => {
      window.removeEventListener('load', trackPagePerformance);
    };
  }, [pathname, searchParams]);
  
  return null;
}

/**
 * Hook for monitoring component-level performance
 */
export function useComponentMonitoring(componentName: string) {
  // Track component renders in development
  useRenderProfiler(componentName);
  
  // Track errors within the component
  useEffect(() => {
    // Create a specific error handler for this component
    return () => {
      // Cleanup if needed
    };
  }, [componentName]);
  
  // Return utilities for manual monitoring from the component
  return {
    trackEvent: (eventName: string, data: Record<string, any> = {}) => {
      metrics.incrementCounter(`component_event`, 1, { 
        component: componentName, 
        event: eventName, 
        ...Object.fromEntries(
          Object.entries(data).map(([k, v]) => [k, String(v)])
        )
      });
    },
    trackTiming: (label: string, milliseconds: number) => {
      trackCustomMetric(`component_timing`, milliseconds, { 
        component: componentName, 
        label 
      });
    },
    trackError: (error: Error | unknown, context: Record<string, any> = {}) => {
      captureError(error, { 
        context: { ...context, component: componentName } 
      });
    }
  };
}

/**
 * Global error boundary component for monitoring
 */
export function ErrorBoundary({ 
  children, 
  fallback 
}: { 
  children: React.ReactNode, 
  fallback: React.ReactNode 
}) {
  const [hasError, setHasError] = React.useState(false);
  
  React.useEffect(() => {
    // Add global error handler
    const handleError = (event: ErrorEvent) => {
      captureError(event.error, {
        context: {
          message: event.message,
          source: event.filename,
          line: event.lineno,
          column: event.colno,
        }
      });
      setHasError(true);
    };
    
    // Add global promise rejection handler
    const handleRejection = (event: PromiseRejectionEvent) => {
      captureError(event.reason, {
        context: {
          type: 'unhandled_promise_rejection',
        }
      });
    };
    
    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleRejection);
    
    return () => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleRejection);
    };
  }, []);
  
  if (hasError) {
    return <>{fallback}</>;
  }
  
  return <>{children}</>;
} 