import { useState, useEffect, useCallback } from 'react';
import { NotificationsService, Notification } from '@/lib/services/notifications';

/**
 * Hook for managing notifications with real-time updates
 */
export function useNotifications(initialUnreadOnly = false) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [unreadOnly, setUnreadOnly] = useState<boolean>(initialUnreadOnly);
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(10);

  // Fetch notifications from API
  const fetchNotifications = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const offset = (page - 1) * pageSize;
      const response = await NotificationsService.getNotifications(unreadOnly, pageSize, offset);
      
      setNotifications(response.notifications);
      setTotalCount(response.total);
      setUnreadCount(response.unread);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load notifications');
      console.error('Error fetching notifications:', err);
    } finally {
      setIsLoading(false);
    }
  }, [page, pageSize, unreadOnly]);

  // Mark a notification as read
  const markAsRead = useCallback(async (notificationId: string) => {
    try {
      await NotificationsService.markAsRead(notificationId);
      
      // Update local state
      setNotifications(prev => 
        prev.map(notification => 
          notification.id === notificationId
            ? { ...notification, read: true }
            : notification
        )
      );
      
      // Decrement unread count
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Error marking notification as read:', err);
    }
  }, []);

  // Mark all notifications as read
  const markAllAsRead = useCallback(async () => {
    try {
      await NotificationsService.markAllAsRead();
      
      // Update local state
      setNotifications(prev => 
        prev.map(notification => ({ ...notification, read: true }))
      );
      
      // Reset unread count
      setUnreadCount(0);
    } catch (err) {
      console.error('Error marking all notifications as read:', err);
    }
  }, []);

  // Delete a notification
  const deleteNotification = useCallback(async (notificationId: string) => {
    try {
      await NotificationsService.deleteNotification(notificationId);
      
      // Update local state
      const notificationToRemove = notifications.find(n => n.id === notificationId);
      setNotifications(prev => prev.filter(n => n.id !== notificationId));
      
      // Update counts
      setTotalCount(prev => prev - 1);
      if (notificationToRemove && !notificationToRemove.read) {
        setUnreadCount(prev => prev - 1);
      }
    } catch (err) {
      console.error('Error deleting notification:', err);
    }
  }, [notifications]);

  // Set up SSE connection for real-time updates
  useEffect(() => {
    // Only set up SSE if we're in a browser environment
    if (typeof window === 'undefined') return;
    
    const sseConnection = NotificationsService.createSSEConnection();
    
    // Initialize the connection
    sseConnection.initialize().catch(err => {
      console.error('Failed to initialize SSE connection:', err);
    });
    
    // Set up listeners for new notifications
    const removeNotificationListener = sseConnection.onNotification((notification) => {
      // Add new notification to the list if it's not already there
      setNotifications(prev => {
        if (prev.some(n => n.id === notification.id)) {
          return prev;
        }
        
        // Only add if we're showing all or if it's unread and we're showing unread only
        if (!unreadOnly || (unreadOnly && !notification.read)) {
          return [notification, ...prev];
        }
        return prev;
      });
      
      // Update total count
      setTotalCount(prev => prev + 1);
    });
    
    // Set up listeners for unread count changes
    const removeCountListener = sseConnection.onUnreadCountChange((count) => {
      setUnreadCount(count);
    });
    
    // Clean up on unmount
    return () => {
      removeNotificationListener();
      removeCountListener();
      sseConnection.close();
    };
  }, [unreadOnly]);

  // Fetch notifications when dependencies change
  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  return {
    notifications,
    unreadCount,
    totalCount,
    isLoading,
    error,
    unreadOnly,
    page,
    pageSize,
    setUnreadOnly,
    setPage,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    refresh: fetchNotifications
  };
} 