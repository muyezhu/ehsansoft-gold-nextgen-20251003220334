// Types
import { getTokenSilently } from '@/lib/auth/auth0Client';

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: string;
  read: boolean;
  created_at: string;
  action_url?: string;
}

export interface NotificationsResponse {
  notifications: Notification[];
  total: number;
  unread: number;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

// Helper function to get auth token
async function getAuthToken(): Promise<string> {
  try {
    // Try to get token from Auth0 client utility
    return await getTokenSilently();
  } catch (error) {
    console.error('Error getting auth token:', error);
    
    // For development mode
    if (process.env.NODE_ENV === 'development') {
      return 'dev_mode_token';
    }
    
    // Fallback to a mock token for development
    return 'mock_token_for_development';
  }
}

// Add this to the window interface for TypeScript
declare global {
  interface Window {
    __auth0Client?: {
      getTokenSilently(): Promise<string>;
    };
  }
}

export const NotificationsService = {
  /**
   * Get user notifications with pagination and filters
   * @param unreadOnly Filter to show only unread notifications
   * @param limit Number of notifications to fetch per page
   * @param offset Pagination offset
   * @returns Notifications, total count, and unread count
   */
  async getNotifications(
    unreadOnly: boolean = false,
    limit: number = 10,
    offset: number = 0
  ): Promise<NotificationsResponse> {
    const token = await getAuthToken();
    
    const queryParams = new URLSearchParams({
      limit: limit.toString(),
      offset: offset.toString(),
      unread_only: unreadOnly.toString()
    });
    
    const response = await fetch(`${API_URL}/notifications?${queryParams.toString()}`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to fetch notifications');
    }
    
    return response.json();
  },
  
  /**
   * Mark a notification as read
   * @param notificationId ID of the notification to mark as read
   */
  async markAsRead(notificationId: string): Promise<void> {
    const token = await getAuthToken();
    
    const response = await fetch(`${API_URL}/notifications/${notificationId}/read`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to mark notification as read');
    }
  },
  
  /**
   * Mark all notifications as read
   */
  async markAllAsRead(): Promise<void> {
    const token = await getAuthToken();
    
    const response = await fetch(`${API_URL}/notifications/read-all`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to mark all notifications as read');
    }
  },
  
  /**
   * Delete a notification
   * @param notificationId ID of the notification to delete
   */
  async deleteNotification(notificationId: string): Promise<void> {
    const token = await getAuthToken();
    
    const response = await fetch(`${API_URL}/notifications/${notificationId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to delete notification');
    }
  },
  
  /**
   * Create an SSE connection for real-time notifications
   * @returns An object with the EventSource and methods to manage it
   */
  createSSEConnection() {
    let eventSource: EventSource | null = null;
    let notificationListeners: ((notification: Notification) => void)[] = [];
    let countListeners: ((count: number) => void)[] = [];
    
    const initialize = async () => {
      // Close any existing connection
      if (eventSource) {
        eventSource.close();
      }
      
      const token = await getAuthToken();
      
      // Create new SSE connection with token in the URL
      const url = `${API_URL}/notifications/sse?token=${encodeURIComponent(token)}`;
      eventSource = new EventSource(url);
      
      // Setup event listeners
      eventSource.addEventListener('notification', (event) => {
        try {
          const notification = JSON.parse(event.data);
          notificationListeners.forEach(listener => listener(notification));
        } catch (error) {
          console.error('Error parsing notification:', error);
        }
      });
      
      eventSource.addEventListener('unread_count', (event) => {
        try {
          const data = JSON.parse(event.data);
          countListeners.forEach(listener => listener(data.count));
        } catch (error) {
          console.error('Error parsing unread count:', error);
        }
      });
      
      eventSource.addEventListener('error', (event) => {
        console.error('SSE error:', event);
        if (eventSource?.readyState === EventSource.CLOSED) {
          // Try to reconnect after a delay
          setTimeout(() => {
            initialize();
          }, 5000);
        }
      });
      
      return eventSource;
    };
    
    return {
      initialize,
      
      close: () => {
        if (eventSource) {
          eventSource.close();
          eventSource = null;
        }
      },
      
      onNotification: (callback: (notification: Notification) => void) => {
        notificationListeners.push(callback);
        return () => {
          notificationListeners = notificationListeners.filter(listener => listener !== callback);
        };
      },
      
      onUnreadCountChange: (callback: (count: number) => void) => {
        countListeners.push(callback);
        return () => {
          countListeners = countListeners.filter(listener => listener !== callback);
        };
      }
    };
  }
}; 