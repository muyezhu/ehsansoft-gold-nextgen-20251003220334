/**
 * Notification service for handling real-time notifications
 * Uses WebSockets with fallback to polling for older browsers or network issues
 */

import { useEffect, useState } from 'react';
import { toast } from '@/components/ui/use-toast';

export type NotificationType = 
  | 'info' 
  | 'success' 
  | 'warning' 
  | 'error' 
  | 'system' 
  | 'transaction' 
  | 'security';

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  link?: string;
  data?: Record<string, any>;
}

// Configuration options for the notification service
interface NotificationServiceConfig {
  webSocketUrl?: string;
  pollingUrl?: string;
  pollingInterval?: number;
  useWebSocket?: boolean;
  showToasts?: boolean;
  maxNotificationsToShow?: number;
}

const DEFAULT_CONFIG: NotificationServiceConfig = {
  webSocketUrl: '/api/notifications/ws',
  pollingUrl: '/api/notifications',
  pollingInterval: 30000, // 30 seconds
  useWebSocket: true,
  showToasts: true,
  maxNotificationsToShow: 50,
};

class NotificationService {
  private config: NotificationServiceConfig;
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectTimeout = 1000;
  private listeners: Array<(notifications: Notification[]) => void> = [];
  private notifications: Notification[] = [];
  private pollingInterval: NodeJS.Timeout | null = null;
  private isPolling = false;
  private userId: string | null = null;
  
  constructor(config: NotificationServiceConfig = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Initialize the notification service for a user
   */
  public init(userId: string): void {
    this.userId = userId;
    
    if (this.config.useWebSocket && typeof window !== 'undefined') {
      this.connectWebSocket();
    } else {
      this.startPolling();
    }
  }

  /**
   * Clean up the notification service
   */
  public cleanup(): void {
    this.closeWebSocket();
    this.stopPolling();
    this.listeners = [];
  }

  /**
   * Subscribe to notification updates
   */
  public subscribe(callback: (notifications: Notification[]) => void): () => void {
    this.listeners.push(callback);
    
    // Immediately provide current notifications to the new listener
    callback([...this.notifications]);
    
    // Return unsubscribe function
    return () => {
      this.listeners = this.listeners.filter(listener => listener !== callback);
    };
  }

  /**
   * Mark a notification as read
   */
  public async markAsRead(notificationId: string): Promise<void> {
    try {
      const response = await fetch(`/api/notifications/${notificationId}/read`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        // Update local state
        this.notifications = this.notifications.map(notif => 
          notif.id === notificationId ? { ...notif, read: true } : notif
        );
        
        // Notify listeners
        this.notifyListeners();
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  }

  /**
   * Mark all notifications as read
   */
  public async markAllAsRead(): Promise<void> {
    try {
      const response = await fetch('/api/notifications/read-all', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        // Update local state
        this.notifications = this.notifications.map(notif => ({ ...notif, read: true }));
        
        // Notify listeners
        this.notifyListeners();
      }
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
    }
  }

  /**
   * Delete a notification
   */
  public async deleteNotification(notificationId: string): Promise<void> {
    try {
      const response = await fetch(`/api/notifications/${notificationId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        // Update local state
        this.notifications = this.notifications.filter(notif => notif.id !== notificationId);
        
        // Notify listeners
        this.notifyListeners();
      }
    } catch (error) {
      console.error('Error deleting notification:', error);
    }
  }

  /**
   * Get unread notifications count
   */
  public getUnreadCount(): number {
    return this.notifications.filter(notif => !notif.read).length;
  }

  /**
   * Get all notifications
   */
  public getNotifications(): Notification[] {
    return [...this.notifications];
  }

  /**
   * Connect to the WebSocket server
   */
  private connectWebSocket(): void {
    if (!this.userId || !this.config.webSocketUrl) return;
    
    try {
      const wsUrl = `${this.config.webSocketUrl}?userId=${this.userId}`;
      this.ws = new WebSocket(wsUrl.replace(/^http/, 'ws'));
      
      this.ws.onopen = this.handleWebSocketOpen.bind(this);
      this.ws.onmessage = this.handleWebSocketMessage.bind(this);
      this.ws.onclose = this.handleWebSocketClose.bind(this);
      this.ws.onerror = this.handleWebSocketError.bind(this);
    } catch (error) {
      console.error('Error connecting to WebSocket:', error);
      this.fallbackToPolling();
    }
  }

  /**
   * Handle WebSocket open event
   */
  private handleWebSocketOpen(): void {
    console.log('WebSocket connection established');
    this.reconnectAttempts = 0;
    this.stopPolling(); // Stop polling if it was active
  }

  /**
   * Handle WebSocket message event
   */
  private handleWebSocketMessage(event: MessageEvent): void {
    try {
      const data = JSON.parse(event.data);
      
      if (data.type === 'notification') {
        const newNotification = data.notification as Notification;
        this.handleNewNotification(newNotification);
      } else if (data.type === 'notifications') {
        const notifications = data.notifications as Notification[];
        this.handleNotificationsUpdate(notifications);
      }
    } catch (error) {
      console.error('Error handling WebSocket message:', error);
    }
  }

  /**
   * Handle WebSocket close event
   */
  private handleWebSocketClose(event: CloseEvent): void {
    console.log(`WebSocket connection closed: ${event.code} ${event.reason}`);
    
    // Attempt to reconnect if it wasn't a normal closure
    if (event.code !== 1000) {
      this.attemptReconnect();
    }
  }

  /**
   * Handle WebSocket error event
   */
  private handleWebSocketError(error: Event): void {
    console.error('WebSocket error:', error);
    this.closeWebSocket();
    this.attemptReconnect();
  }

  /**
   * Attempt to reconnect to the WebSocket server
   */
  private attemptReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.log('Maximum reconnect attempts reached, falling back to polling');
      this.fallbackToPolling();
      return;
    }
    
    this.reconnectAttempts++;
    const delay = this.reconnectTimeout * Math.pow(2, this.reconnectAttempts - 1);
    
    console.log(`Attempting to reconnect in ${delay}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
    
    setTimeout(() => {
      this.connectWebSocket();
    }, delay);
  }

  /**
   * Close the WebSocket connection
   */
  private closeWebSocket(): void {
    if (this.ws) {
      this.ws.onopen = null;
      this.ws.onmessage = null;
      this.ws.onclose = null;
      this.ws.onerror = null;
      
      if (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING) {
        this.ws.close();
      }
      
      this.ws = null;
    }
  }

  /**
   * Fall back to polling if WebSocket fails
   */
  private fallbackToPolling(): void {
    console.log('Falling back to polling for notifications');
    this.startPolling();
  }

  /**
   * Start polling for notifications
   */
  private startPolling(): void {
    if (this.isPolling || !this.userId) return;
    
    this.isPolling = true;
    this.fetchNotifications(); // Fetch immediately
    
    // Set up polling interval
    this.pollingInterval = setInterval(() => {
      this.fetchNotifications();
    }, this.config.pollingInterval);
  }

  /**
   * Stop polling for notifications
   */
  private stopPolling(): void {
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = null;
    }
    this.isPolling = false;
  }

  /**
   * Fetch notifications via API
   */
  private async fetchNotifications(): Promise<void> {
    if (!this.userId || !this.config.pollingUrl) return;
    
    try {
      const response = await fetch(this.config.pollingUrl);
      
      if (response.ok) {
        const data = await response.json();
        this.handleNotificationsUpdate(data.notifications);
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  }

  /**
   * Handle a new notification
   */
  private handleNewNotification(notification: Notification): void {
    // Add to the beginning of the array
    this.notifications = [notification, ...this.notifications]
      .slice(0, this.config.maxNotificationsToShow);
    
    // Show toast for the new notification if enabled
    if (this.config.showToasts && !notification.read) {
      this.showNotificationToast(notification);
    }
    
    // Notify listeners
    this.notifyListeners();
  }

  /**
   * Handle a full notifications update
   */
  private handleNotificationsUpdate(notifications: Notification[]): void {
    // Get new notifications that aren't in the current list
    const currentIds = new Set(this.notifications.map(n => n.id));
    const newNotifications = notifications.filter(n => !currentIds.has(n.id));
    
    // Update the notifications array
    this.notifications = notifications.slice(0, this.config.maxNotificationsToShow);
    
    // Show toasts for new unread notifications if enabled
    if (this.config.showToasts) {
      newNotifications
        .filter(n => !n.read)
        .forEach(this.showNotificationToast.bind(this));
    }
    
    // Notify listeners
    this.notifyListeners();
  }

  /**
   * Notify all listeners with the current notifications
   */
  private notifyListeners(): void {
    const notificationsCopy = [...this.notifications];
    this.listeners.forEach(listener => {
      listener(notificationsCopy);
    });
  }

  /**
   * Show a toast for a notification
   */
  private showNotificationToast(notification: Notification): void {
    toast({
      title: notification.title,
      description: notification.message,
      variant: this.mapNotificationTypeToVariant(notification.type),
    });
  }

  /**
   * Map notification type to toast variant
   */
  private mapNotificationTypeToVariant(type: NotificationType): 'default' | 'destructive' {
    switch (type) {
      case 'error':
      case 'warning':
        return 'destructive';
      default:
        return 'default';
    }
  }
}

// Create a singleton instance
export const notificationService = new NotificationService();

/**
 * React hook for using the notification service
 */
export function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  
  useEffect(() => {
    // Subscribe to notifications
    const unsubscribe = notificationService.subscribe(newNotifications => {
      setNotifications(newNotifications);
      setUnreadCount(newNotifications.filter(n => !n.read).length);
    });
    
    // Cleanup subscription on unmount
    return () => {
      unsubscribe();
    };
  }, []);
  
  return {
    notifications,
    unreadCount,
    markAsRead: notificationService.markAsRead.bind(notificationService),
    markAllAsRead: notificationService.markAllAsRead.bind(notificationService),
    deleteNotification: notificationService.deleteNotification.bind(notificationService),
  };
} 