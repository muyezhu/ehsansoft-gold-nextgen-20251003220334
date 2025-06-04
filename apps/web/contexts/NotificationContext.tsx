import React, { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { Notification, NotificationsState, NotificationType } from '../types/notification-unified';

// Initial state for notifications
const initialState: NotificationsState = {
  notifications: [],
  unreadCount: 0,
  isLoading: false,
  error: null,
};

// Context interface
interface NotificationContextProps {
  notificationsState: NotificationsState;
  addNotification: (notification: Omit<Notification, 'id' | 'createdAt' | 'read'>) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  removeNotification: (id: string) => void;
  clearAllNotifications: () => void;
  fetchNotifications: () => Promise<void>;
}

// Create context
const NotificationContext = createContext<NotificationContextProps | undefined>(undefined);

// Generate a unique ID for notifications
const generateId = () => Math.random().toString(36).substring(2, 9);

interface NotificationProviderProps {
  children: ReactNode;
}

export const NotificationProvider: React.FC<NotificationProviderProps> = ({ children }) => {
  const [state, setState] = useState<NotificationsState>(initialState);

  // Fetch notifications (mock implementation)
  const fetchNotifications = async () => {
    setState((prev: NotificationsState) => ({ ...prev, isLoading: true, error: null }));
    try {
      // This would be replaced with an actual API call
      const mockNotifications: Notification[] = [
        {
          id: generateId(),
          title: 'Gold purchase successful',
          message: 'Your gold purchase of 0.5g has been completed successfully.',
          type: 'success',
          read: false,
          createdAt: new Date().toISOString(),
        },
        {
          id: generateId(),
          title: 'Price alert',
          message: 'Gold price has increased by 2% in the last hour.',
          type: 'info',
          read: false,
          createdAt: new Date(Date.now() - 3600000).toISOString(),
        },
      ];
      
      setState((prev: NotificationsState) => ({
        ...prev, 
        notifications: mockNotifications,
        unreadCount: mockNotifications.filter(n => !n.read).length,
        isLoading: false
      }));
    } catch (error) {
      setState((prev: NotificationsState) => ({
        ...prev,
        isLoading: false,
        error: 'Failed to fetch notifications',
      }));
    }
  };

  // Add a new notification
  const addNotification = (notification: Omit<Notification, 'id' | 'createdAt' | 'read'>) => {
    const newNotification: Notification = {
      ...notification,
      id: generateId(),
      createdAt: new Date().toISOString(),
      read: false,
    };

    setState((prev: NotificationsState) => ({
      ...prev,
      notifications: [newNotification, ...prev.notifications],
      unreadCount: prev.unreadCount + 1,
    }));
  };

  // Mark a notification as read
  const markAsRead = (id: string) => {
    setState((prev: NotificationsState) => {
      const updatedNotifications = prev.notifications.map((notification: Notification) =>
        notification.id === id ? { ...notification, read: true } : notification
      );
      return {
        ...prev,
        notifications: updatedNotifications,
        unreadCount: updatedNotifications.filter((n: Notification) => !n.read).length,
      };
    });
  };

  // Mark all notifications as read
  const markAllAsRead = () => {
    setState((prev: NotificationsState) => ({
      ...prev,
      notifications: prev.notifications.map(notification => ({ ...notification, read: true })),
      unreadCount: 0,
    }));
  };

  // Remove a specific notification
  const removeNotification = (id: string) => {
    setState((prev: NotificationsState) => {
      const updatedNotifications = prev.notifications.filter(
        notification => notification.id !== id
      );
      return {
        ...prev,
        notifications: updatedNotifications,
        unreadCount: updatedNotifications.filter(n => !n.read).length,
      };
    });
  };

  // Clear all notifications
  const clearAllNotifications = () => {
    setState((prev: NotificationsState) => ({
      ...prev,
      notifications: [],
      unreadCount: 0,
    }));
  };

  // Initialize notifications when the component mounts
  useEffect(() => {
    fetchNotifications();
  }, []);

  return (
    <NotificationContext.Provider
      value={{
        notificationsState: state,
        addNotification,
        markAsRead,
        markAllAsRead,
        removeNotification,
        clearAllNotifications,
        fetchNotifications,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

// Custom hook to use the notification context
export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
}; 