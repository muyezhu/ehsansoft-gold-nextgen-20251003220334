/**
 * Error tracking and monitoring utilities
 * 
 * This module provides error tracking functionality that integrates with
 * our monitoring system. It includes utilities for capturing and reporting
 * errors from both client and server-side code.
 */

import { metrics } from './metrics';

// Error severity levels
export enum ErrorSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

interface ErrorDetails {
  message: string;
  stack?: string;
  context?: Record<string, any>;
  severity?: ErrorSeverity;
  userId?: string;
  path?: string;
}

/**
 * Capture and report an error with detailed context
 */
export function captureError(error: Error | unknown, details: Partial<ErrorDetails> = {}) {
  try {
    // Extract info from the error
    const errorInstance = error instanceof Error ? error : new Error(String(error));
    
    // Combine error info with provided details
    const errorDetails: ErrorDetails = {
      message: errorInstance.message || 'Unknown error',
      stack: errorInstance.stack,
      context: details.context || {},
      severity: details.severity || ErrorSeverity.MEDIUM,
      userId: details.userId,
      path: details.path || (typeof window !== 'undefined' ? window.location.pathname : ''),
    };
    
    // Log the error (in development)
    if (process.env.NODE_ENV !== 'production') {
      console.error('[Error Captured]', errorDetails);
    }
    
    // Record the error in metrics
    recordErrorInMetrics(errorDetails);
    
    // Send to external error tracking service (if configured)
    if (process.env.NEXT_PUBLIC_ERROR_TRACKING_ENABLED === 'true') {
      sendToErrorTrackingService(errorDetails);
    }
    
    return errorDetails;
  } catch (e) {
    // Fallback if error tracking itself fails
    console.error('Error tracking failed:', e);
    return null;
  }
}

/**
 * Capture errors from async functions or promises
 */
export function withErrorCapture<T>(
  fn: () => Promise<T>,
  details: Partial<ErrorDetails> = {}
): Promise<T> {
  return fn().catch((error) => {
    captureError(error, details);
    throw error; // Re-throw the error after capturing
  });
}

/**
 * Higher-order function to wrap API handlers with error capturing
 */
export function withErrorTracking<T extends (...args: any[]) => Promise<any>>(
  handler: T,
  details: Partial<ErrorDetails> = {}
): T {
  return (async (...args: Parameters<T>) => {
    try {
      return await handler(...args);
    } catch (error) {
      captureError(error, details);
      throw error; // Re-throw the error after capturing
    }
  }) as T;
}

/**
 * Hook to capture and report React component errors
 */
export function useErrorBoundary() {
  return {
    onError: (error: Error, info: { componentStack: string }) => {
      captureError(error, {
        context: { componentStack: info.componentStack },
        severity: ErrorSeverity.HIGH,
      });
    },
  };
}

/**
 * Record error in application metrics
 */
function recordErrorInMetrics(details: ErrorDetails) {
  // Extract the error type for cleaner grouping
  const errorType = details.message.split(':')[0].trim() || 'UnknownError';
  
  // Record in metrics for monitoring
  metrics.recordClientError(errorType, details.path || 'unknown');
  
  // Record based on severity
  metrics.incrementCounter('errors_by_severity', 1, { severity: details.severity || 'medium' });
  
  // If user ID is available, track errors by user
  if (details.userId) {
    metrics.incrementCounter('errors_by_user', 1, { userId: details.userId });
  }
}

/**
 * Send error to external error tracking service
 * This is a placeholder - replace with your actual error tracking service integration
 */
function sendToErrorTrackingService(details: ErrorDetails) {
  // Integration with services like Sentry, Bugsnag, etc.
  // Example:
  // Sentry.captureException(new Error(details.message), {
  //   extra: details.context,
  //   tags: {
  //     severity: details.severity,
  //     userId: details.userId,
  //     path: details.path,
  //   },
  // });
  
  // For now, we'll just simulate sending the error
  const serviceEndpoint = process.env.ERROR_TRACKING_ENDPOINT;
  if (serviceEndpoint && typeof fetch !== 'undefined') {
    // Don't await the response - fire and forget to avoid blocking
    fetch(serviceEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(details),
    }).catch(e => {
      // Don't let this throw - just log quietly
      console.error('Failed to send error to tracking service:', e);
    });
  }
} 