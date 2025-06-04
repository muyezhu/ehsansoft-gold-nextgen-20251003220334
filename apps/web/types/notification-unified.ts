/**
 * Unified Notification Types
 * 
 * This file contains all notification-related types consolidated from multiple sources.
 * It should be the single source of truth for notification types in the application.
 */

/**
 * Notification type enum
 * This combines both the UI notification types (success, error, etc.)
 * and the semantic notification types (ACCOUNT, TRANSACTION, etc.)
 */
export enum NotificationType {
  // UI notification types
  SUCCESS = 'success',
  ERROR = 'error',
  WARNING = 'warning',
  INFO = 'info',
  
  // Business notification types
  ACCOUNT = 'account',
  TRANSACTION = 'transaction',
  PRICE_ALERT = 'price_alert',
  SYSTEM = 'system',
  MARKETING = 'marketing',
  SECURITY = 'security'
}

/**
 * Notification priority levels
 */
export enum NotificationPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

/**
 * Notification status
 */
export enum NotificationStatus {
  UNREAD = 'unread',
  READ = 'read',
  ARCHIVED = 'archived'
}

/**
 * Notification delivery channels
 */
export enum NotificationChannel {
  EMAIL = 'email',
  IN_APP = 'inApp',
  SMS = 'sms', // Reserved for future use
  PUSH = 'push'  // Reserved for future use
}

/**
 * User notification preferences
 */
export interface NotificationPreferences {
  settings: {
    [key in NotificationType]?: {
      [channel in NotificationChannel]?: boolean;
    };
  };
  quietHours: {
    enabled: boolean;
    start: string; // "HH:MM" format
    end: string;   // "HH:MM" format
  };
}

/**
 * Core notification interface
 */
export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string; // Main notification message
  content?: string; // Optional detailed content
  priority: NotificationPriority;
  read: boolean;
  createdAt: string;
  expiresAt?: string;
  link?: string;
  data?: Record<string, any>;
  autoClose?: boolean;
  duration?: number; // Duration in ms for auto-close
}

/**
 * Action that can be taken on a notification
 */
export interface NotificationAction {
  label: string;
  action: string;
  url?: string;
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
}

/**
 * Notifications grouped by date
 */
export interface NotificationsByDate {
  date: string;
  notifications: Notification[];
}

/**
 * Grouped notifications used by the UI components
 */
export interface NotificationGroup {
  date: string;
  notifications: Notification[];
}

/**
 * Notification statistics
 */
export interface NotificationStats {
  total: number;
  unread: number;
  byType: Partial<Record<NotificationType, number>>;
}

/**
 * API response for notifications
 */
export interface NotificationResponse {
  notifications: Notification[];
  stats: NotificationStats;
  cursor?: string;
}

/**
 * Filter options for fetching notifications
 */
export interface NotificationFilter {
  type?: NotificationType[];
  status?: NotificationStatus[];
  priority?: NotificationPriority[];
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  cursor?: string;
}

/**
 * Notification state maintained in the context
 */
export interface NotificationsState {
  notifications: Notification[];
  unreadCount: number;
  isLoading: boolean;
  error: string | null;
}

// For backwards compatibility with the UI toast system
export type ToastType = 'default' | 'destructive';

/**
 * Maps notification type to toast variant
 */
export function mapNotificationTypeToToast(type: NotificationType): ToastType {
  switch (type) {
    case NotificationType.ERROR:
    case NotificationType.WARNING:
      return 'destructive';
    default:
      return 'default';
  }
} 