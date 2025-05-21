"use client";

import { useState, useEffect, createContext, useContext, ReactNode } from 'react';
import { AlertCircle, CheckCircle, Info, X } from 'lucide-react';
import { cn } from '../lib/utils';

export interface NotificationProps {
  id?: string;
  type: 'success' | 'error' | 'info';
  message: string;
  duration?: number;
  onClose?: () => void;
}

type NotificationContextType = {
  notifications: NotificationItem[];
  addNotification: (notification: Omit<NotificationProps, 'id'>) => string;
  removeNotification: (id: string) => void;
};

type NotificationItem = NotificationProps & { id: string };

const Notification = ({ type, message, duration = 5000, onClose }: NotificationProps) => {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
      onClose?.();
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, onClose]);

  const getIcon = () => {
    switch (type) {
      case 'success':
        return <CheckCircle className="w-5 h-5 text-success ml-3 flex-shrink-0" />;
      case 'error':
        return <AlertCircle className="w-5 h-5 text-error ml-3 flex-shrink-0" />;
      case 'info':
        return <Info className="w-5 h-5 text-info ml-3 flex-shrink-0" />;
      default:
        return null;
    }
  };

  const getBgColor = () => {
    switch (type) {
      case 'success':
        return 'bg-success-light border-success/20';
      case 'error':
        return 'bg-error-light border-error/20';
      case 'info':
        return 'bg-info-light border-info/20';
      default:
        return 'bg-gray-100 border-gray-200';
    }
  };

  const getTextColor = () => {
    switch (type) {
      case 'success':
        return 'text-success';
      case 'error':
        return 'text-error';
      case 'info':
        return 'text-info';
      default:
        return 'text-gray-700';
    }
  };

  if (!isVisible) return null;

  return (
    <div
      className={`flex items-center p-4 rounded-xl shadow-sm border ${getBgColor()} max-w-md w-full animate-in fade-in slide-in-from-bottom-4 duration-300`}
    >
      {getIcon()}
      <p className={`text-sm flex-1 ${getTextColor()}`}>{message}</p>
      <button
        onClick={() => {
          setIsVisible(false);
          onClose?.();
        }}
        className="ml-2 text-gray-500 hover:text-gray-700 transition-colors"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

// Generate a random string for notification IDs
export const generateRandomString = () => {
  return Math.random().toString(36).substring(2, 10);
};

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

interface NotificationProviderProps {
  children: ReactNode;
}

export function NotificationProvider({ children }: NotificationProviderProps) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const addNotification = (notification: Omit<NotificationProps, 'id'>) => {
    const id = generateRandomString();
    const newNotification = { ...notification, id };
    
    setNotifications(prev => [...prev, newNotification]);
    return id;
  };

  const removeNotification = (id: string) => {
    setNotifications(prev => prev.filter(notification => notification.id !== id));
  };

  return (
    <NotificationContext.Provider value={{ notifications, addNotification, removeNotification }}>
      {children}
      <div className="notification-container">
        {notifications.map((notification) => (
          <Notification
            key={notification.id}
            {...notification}
            onClose={() => removeNotification(notification.id)}
          />
        ))}
      </div>
    </NotificationContext.Provider>
  );
}

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};

export default Notification; 