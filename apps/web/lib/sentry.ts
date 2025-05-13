// @ts-ignore - Package will be installed in production
import * as Sentry from '@sentry/nextjs';

const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN;
const ENVIRONMENT = process.env.NODE_ENV || 'development';

// Define Sentry types in case the package is not installed
type SeverityLevel = 'fatal' | 'error' | 'warning' | 'log' | 'info' | 'debug';

interface SentryEvent {
  user?: {
    id?: string;
    ip_address?: string;
    email?: string;
    [key: string]: any;
  };
  request?: {
    headers?: {
      host?: string;
      [key: string]: any;
    };
    [key: string]: any;
  };
  [key: string]: any;
}

export function initSentry() {
  if (!SENTRY_DSN) {
    console.warn('Sentry DSN not found. Error tracking will be disabled.');
    return;
  }

  try {
    Sentry.init({
      dsn: SENTRY_DSN,
      environment: ENVIRONMENT,
      tracesSampleRate: ENVIRONMENT === 'production' ? 0.1 : 1.0,
      replaysSessionSampleRate: ENVIRONMENT === 'production' ? 0.1 : 1.0,
      replaysOnErrorSampleRate: 1.0,
      integrations: [
        // Add any additional integrations here
        new Sentry.Replay({
          maskAllText: false,
          blockAllMedia: true,
        }),
      ],
      // Mask sensitive data
      beforeSend(event: SentryEvent) {
        // Filter out sensitive information
        if (event.user) {
          delete event.user.ip_address;
          delete event.user.email;
        }
        
        // Don't send events from localhost in production
        if (
          ENVIRONMENT === 'production' &&
          event.request?.headers?.host?.includes('localhost')
        ) {
          return null;
        }
        
        return event;
      },
    });
  } catch (error) {
    console.error('Failed to initialize Sentry:', error);
  }
}

export function captureException(error: Error, context?: Record<string, any>) {
  try {
    Sentry.captureException(error, { 
      extra: context,
    });
  } catch (e) {
    console.error('Failed to capture exception:', error);
  }
}

export function captureMessage(message: string, level: SeverityLevel = 'info') {
  try {
    Sentry.captureMessage(message, level as any);
  } catch (e) {
    console.error('Failed to capture message:', message);
  }
}

export function setUserContext(
  userId: string | null,
  additionalData: Record<string, any> = {}
) {
  try {
    if (userId) {
      Sentry.setUser({ 
        id: userId,
        ...additionalData,
      });
    } else {
      Sentry.setUser(null);
    }
  } catch (e) {
    console.error('Failed to set user context:', userId);
  }
}

export function addBreadcrumb(
  message: string, 
  category: string, 
  level: SeverityLevel = 'info',
  data?: Record<string, any>
) {
  try {
    Sentry.addBreadcrumb({
      message,
      category,
      level: level as any,
      data,
    });
  } catch (e) {
    console.error('Failed to add breadcrumb:', message);
  }
} 