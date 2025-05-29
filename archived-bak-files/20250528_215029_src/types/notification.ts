// Notification type string literals
export type NotificationType = 'success' | 'error' | 'warning' | 'info';

// Basic notification interface
export interface Notification {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  read: boolean;
  createdAt: string;
  link?: string;  // Optional link to navigate when clicked
  autoClose?: boolean;  // Whether to auto-close the notification
  duration?: number;  // Duration in ms before auto-close
}

// Notification state maintained in the context
export interface NotificationsState {
  notifications: Notification[];
  unreadCount: number;
  isLoading: boolean;
  error: string | null;
} 