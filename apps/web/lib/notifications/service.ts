import { prisma } from '../prisma';
import { redis } from '../redis';
import type {
  Notification,
  NotificationType,
  NotificationPriority,
  NotificationStatus,
  NotificationResponse,
  NotificationFilter,
  NotificationPreferences,
  NotificationChannel,
  NotificationsByDate
} from '@/types/notification-unified';

export interface NotificationData {
  userId: string;
  type: NotificationType;
  title: string;
  content: string;
  data?: Record<string, any>;
  priority?: NotificationPriority;
  expiresAt?: Date;
}

/**
 * Create a new notification and publish it to Redis for real-time delivery
 */
export async function createNotification(data: NotificationData) {
  // Create notification in database
  const notification = await prisma.notification.create({
    data: {
      userId: data.userId,
      type: data.type,
      title: data.title,
      content: data.content,
      data: data.data || {},
      priority: data.priority || 'normal',
      expiresAt: data.expiresAt,
    }
  });
  
  // Publish to Redis for WebSocket delivery
  await redis.publish('notifications', JSON.stringify(notification));
  
  return notification;
}

/**
 * Get all notifications for a user
 */
export async function getUserNotifications(userId: string, options: {
  limit?: number;
  offset?: number;
  read?: boolean;
  types?: NotificationType[];
} = {}) {
  const { limit = 20, offset = 0, read, types } = options;
  
  return prisma.notification.findMany({
    where: {
      userId,
      ...(read !== undefined ? { read } : {}),
      ...(types?.length ? { type: { in: types } } : {})
    },
    orderBy: {
      createdAt: 'desc'
    },
    take: limit,
    skip: offset
  });
}

/**
 * Get unread notification count for a user
 */
export async function getUnreadCount(userId: string) {
  return prisma.notification.count({
    where: {
      userId,
      read: false
    }
  });
}

/**
 * Mark a notification as read
 */
export async function markAsRead(notificationId: string, userId: string) {
  return prisma.notification.updateMany({
    where: {
      id: notificationId,
      userId // Ensure the notification belongs to the user
    },
    data: {
      read: true
    }
  });
}

/**
 * Mark all notifications as read for a user
 */
export async function markAllAsRead(userId: string, options: {
  types?: NotificationType[];
} = {}) {
  const { types } = options;
  
  return prisma.notification.updateMany({
    where: {
      userId,
      read: false,
      ...(types?.length ? { type: { in: types } } : {})
    },
    data: {
      read: true
    }
  });
}

/**
 * Delete a notification
 */
export async function deleteNotification(notificationId: string, userId: string) {
  return prisma.notification.deleteMany({
    where: {
      id: notificationId,
      userId // Ensure the notification belongs to the user
    }
  });
}

/**
 * Delete all notifications for a user
 */
export async function deleteAllNotifications(userId: string, options: {
  types?: NotificationType[];
  readOnly?: boolean;
} = {}) {
  const { types, readOnly } = options;
  
  return prisma.notification.deleteMany({
    where: {
      userId,
      ...(readOnly ? { read: true } : {}),
      ...(types?.length ? { type: { in: types } } : {})
    }
  });
}

/**
 * Send a system notification to multiple users
 */
export async function sendBulkNotification(data: Omit<NotificationData, 'userId'>, userIds: string[]) {
  const notifications = await Promise.all(
    userIds.map(userId =>
      createNotification({
        ...data,
        userId
      })
    )
  );
  
  return notifications;
}

/**
 * Service for handling all notification operations
 */
class NotificationService {
  private apiBase = '/api/notifications';
  
  async getNotifications(params?: { limit?: number; unreadOnly?: boolean }): Promise<Notification[]> {
    try {
      const queryParams = new URLSearchParams();
      if (params?.limit) queryParams.append('limit', params.limit.toString());
      if (params?.unreadOnly) queryParams.append('unreadOnly', 'true');
      
      const url = `${this.apiBase}?${queryParams.toString()}`;
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch notifications: ${response.statusText}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('Error fetching notifications:', error);
      throw error;
    }
  }
  
  async markAsRead(notificationId: string): Promise<void> {
    try {
      const response = await fetch(`${this.apiBase}/${notificationId}/read`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error(`Failed to mark notification as read: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
      throw error;
    }
  }
  
  async markAllAsRead(): Promise<void> {
    try {
      const response = await fetch(`${this.apiBase}/read-all`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error(`Failed to mark all notifications as read: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      throw error;
    }
  }
  
  async deleteNotification(notificationId: string): Promise<void> {
    try {
      const response = await fetch(`${this.apiBase}/${notificationId}`, {
        method: 'DELETE',
      });
      
      if (!response.ok) {
        throw new Error(`Failed to delete notification: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error deleting notification:', error);
      throw error;
    }
  }
  
  async getPreferences(): Promise<NotificationPreferences> {
    try {
      const response = await fetch(`${this.apiBase}/preferences`);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch notification preferences: ${response.statusText}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('Error fetching notification preferences:', error);
      throw error;
    }
  }
  
  async updatePreferences(preferences: NotificationPreferences): Promise<NotificationPreferences> {
    try {
      const response = await fetch(`${this.apiBase}/preferences`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(preferences),
      });
      
      if (!response.ok) {
        throw new Error(`Failed to update notification preferences: ${response.statusText}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('Error updating notification preferences:', error);
      throw error;
    }
  }
  
  groupNotificationsByDate(notifications: Notification[]): NotificationsByDate[] {
    const grouped: { [key: string]: Notification[] } = {};
    
    for (const notification of notifications) {
      // Format date as YYYY-MM-DD
      const date = new Date(notification.createdAt).toISOString().split('T')[0];
      
      if (!grouped[date]) {
        grouped[date] = [];
      }
      
      grouped[date].push(notification);
    }
    
    // Convert to array and sort by date (newest first)
    return Object.entries(grouped)
      .map(([date, notifications]) => ({ date, notifications }))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }
  
  getDefaultPreferences(): NotificationPreferences {
    return {
      settings: {
        'ACCOUNT': {
          'EMAIL': true,
          'IN_APP': true,
        },
        'TRANSACTION': {
          'EMAIL': true,
          'IN_APP': true,
        },
        'PRICE_ALERT': {
          'EMAIL': true,
          'IN_APP': true,
        },
        'SYSTEM': {
          'EMAIL': true,
          'IN_APP': true,
        },
        'MARKETING': {
          'EMAIL': false,
          'IN_APP': true,
        },
      },
      quietHours: {
        enabled: false,
        start: '22:00',
        end: '08:00',
      },
    };
  }
}

// Export a singleton instance
export const notificationService = new NotificationService(); 