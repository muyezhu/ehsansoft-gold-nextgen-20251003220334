'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Bell } from 'lucide-react';
import { 
  Popover, 
  PopoverContent, 
  PopoverTrigger 
} from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { NotificationList } from './NotificationList';
import { notificationService } from '@/lib/notifications/service';
import { Notification } from '@/types/notification-unified';
import { useRouter } from 'next/navigation';

interface NotificationBellProps {
  className?: string;
}

export function NotificationBell({ className }: NotificationBellProps) {
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const closeTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  // Load initial stats
  useEffect(() => {
    const fetchStats = async () => {
      try {
        setIsLoading(true);
        const stats = await notificationService.getStats();
        setUnreadCount(stats.unread);
      } catch (error) {
        console.error('Failed to fetch notification stats:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchStats();
  }, []);
  
  // Subscribe to real-time notifications
  useEffect(() => {
    const unsubscribe = notificationService.subscribeToRealTimeNotifications(
      (notification: Notification) => {
        setUnreadCount(prev => prev + 1);
        
        // Show notification briefly
        if ('Notification' in window && Notification.permission === 'granted') {
          const browserNotification = new Notification(notification.title, {
            body: notification.content,
            icon: '/icons/notification-icon.png'
          });
          
          browserNotification.onclick = () => {
            window.focus();
            if (notification.link) {
              router.push(notification.link);
            } else {
              setIsOpen(true);
            }
          };
        }
      },
      (error) => {
        console.error('Notification subscription error:', error);
      }
    );
    
    return () => unsubscribe();
  }, [router]);
  
  // Request browser notification permission on first interaction
  const requestNotificationPermission = () => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  };
  
  const handleOpenChange = (open: boolean) => {
    // Clear any existing timeout
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    
    if (open) {
      requestNotificationPermission();
    }
    
    setIsOpen(open);
  };
  
  const handleMarkAllAsRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setUnreadCount(0);
    } catch (error) {
      console.error('Failed to mark all as read:', error);
    }
  };
  
  const handleViewAllNotifications = () => {
    router.push('/notifications');
    setIsOpen(false);
  };
  
  return (
    <Popover open={isOpen} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button 
          variant="ghost" 
          size="icon" 
          className={`relative ${className || ''}`}
          aria-label={`Notifications ${unreadCount > 0 ? `(${unreadCount} unread)` : ''}`}
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute top-0 right-0 h-4 min-w-4 text-[10px] font-medium flex items-center justify-center rounded-full bg-red-500 text-white px-1">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[350px] p-0 mr-4" align="end">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="font-semibold text-sm">Notifications</h3>
          {unreadCount > 0 && (
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-xs h-7 px-2" 
              onClick={handleMarkAllAsRead}
            >
              Mark all as read
            </Button>
          )}
        </div>
        
        <NotificationList 
          maxHeight={400} 
          onNotificationClick={() => {
            // Close after a short delay to allow navigation
            closeTimeoutRef.current = setTimeout(() => setIsOpen(false), 100);
          }}
        />
        
        <div className="p-2 border-t">
          <Button 
            variant="ghost" 
            size="sm" 
            className="w-full text-xs h-8" 
            onClick={handleViewAllNotifications}
          >
            View all notifications
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
} 