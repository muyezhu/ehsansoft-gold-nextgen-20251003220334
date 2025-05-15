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
import { Notification } from '@/lib/notifications/types';
import { useRouter } from 'next/navigation';
import { LiveRegion, ScreenReaderOnly, usePreviousValue } from '@/components/ui/AccessibilityUtils';

interface NotificationBellProps {
  className?: string;
}

export function NotificationBell({ className }: NotificationBellProps) {
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [announcement, setAnnouncement] = useState('');
  const router = useRouter();
  const closeTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const previousUnreadCount = usePreviousValue(unreadCount);
  const hasViewedRef = useRef(false);
  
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
  
  // Listen for notification read events
  useEffect(() => {
    const handleNotificationRead = () => {
      // Decrement the unread count when a notification is read
      setUnreadCount(prevCount => Math.max(0, prevCount - 1));
    };
    
    // Add event listener for custom notification read event
    window.addEventListener('notificationRead', handleNotificationRead);
    
    // Cleanup
    return () => {
      window.removeEventListener('notificationRead', handleNotificationRead);
    };
  }, []);
  
  // Announce unread count changes to screen readers
  useEffect(() => {
    if (previousUnreadCount !== undefined && previousUnreadCount !== unreadCount) {
      if (unreadCount > previousUnreadCount) {
        setAnnouncement(`You have ${unreadCount} unread notifications, ${unreadCount - previousUnreadCount} new`);
      } else if (unreadCount === 0 && previousUnreadCount > 0) {
        setAnnouncement('All notifications have been read');
      } else if (unreadCount < previousUnreadCount) {
        setAnnouncement(`You now have ${unreadCount} unread notifications`);
      }
    }
  }, [unreadCount, previousUnreadCount]);
  
  // Subscribe to real-time notifications
  useEffect(() => {
    const unsubscribe = notificationService.subscribeToRealTimeNotifications(
      (notification: Notification) => {
        setUnreadCount(prev => prev + 1);
        setAnnouncement(`New notification: ${notification.title}`);
        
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
  
  // Effect to refresh unread count when popover is opened
  useEffect(() => {
    if (isOpen && unreadCount > 0) {
      // Mark notifications as viewed when popover is opened
      // We use hasViewedRef to prevent marking as read multiple times during one opening
      if (!hasViewedRef.current) {
        hasViewedRef.current = true;
        
        // We don't immediately reset the count to preserve the UI until user has had time to see notifications
        // After a short delay (to let user see notification content), update the unread count
        const timer = setTimeout(async () => {
          try {
            // Fetch latest stats to show accurate count after user has viewed notifications
            const stats = await notificationService.getStats();
            setUnreadCount(stats.unread);
          } catch (error) {
            console.error('Failed to update notification stats after viewing:', error);
          }
        }, 1000);
        
        return () => clearTimeout(timer);
      }
    } else if (!isOpen) {
      // Reset the viewed flag when popover is closed
      hasViewedRef.current = false;
    }
  }, [isOpen, unreadCount]);
  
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
    
    // Announce the popover state change
    setAnnouncement(open ? 'Notifications panel opened' : 'Notifications panel closed');
  };
  
  const handleMarkAllAsRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setUnreadCount(0);
      setAnnouncement('All notifications marked as read');
    } catch (error) {
      console.error('Failed to mark all as read:', error);
      setAnnouncement('Failed to mark all notifications as read');
    }
  };
  
  const handleViewAllNotifications = () => {
    router.push('/account/notifications');
    setIsOpen(false);
    setAnnouncement('Navigating to all notifications');
  };
  
  // Keyboard handlers for better accessibility
  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Close on escape
    if (e.key === 'Escape' && isOpen) {
      setIsOpen(false);
    }
  };
  
  return (
    <>
      <LiveRegion>{announcement}</LiveRegion>
      <Popover open={isOpen} onOpenChange={handleOpenChange}>
        <PopoverTrigger asChild>
          <Button 
            variant="ghost" 
            size="icon" 
            className={`relative ${className || ''}`}
            aria-label={`Notifications ${unreadCount > 0 ? `(${unreadCount} unread)` : ''}`}
            aria-haspopup="dialog"
            onKeyDown={handleKeyDown}
          >
            <ScreenReaderOnly label={`Notifications ${unreadCount > 0 ? `(${unreadCount} unread)` : ''}`} />
            <Bell className="h-5 w-5" aria-hidden="true" />
            {unreadCount > 0 && (
              <span 
                className="absolute top-0 right-0 h-4 min-w-4 text-[10px] font-medium flex items-center justify-center rounded-full bg-red-500 text-white px-1"
                aria-hidden="true"
              >
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent 
          className="w-[350px] p-0 mr-4" 
          align="end"
          role="dialog"
          aria-label="Notifications panel"
        >
          <div className="flex items-center justify-between p-4 border-b">
            <h3 className="font-semibold text-sm" id="notifications-title">Notifications</h3>
            {unreadCount > 0 && (
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-xs h-7 px-2" 
                onClick={handleMarkAllAsRead}
                aria-label="Mark all notifications as read"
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
            aria-labelledby="notifications-title"
          />
          
          <div className="p-2 border-t">
            <Button 
              variant="ghost" 
              size="sm" 
              className="w-full text-xs h-8" 
              onClick={handleViewAllNotifications}
              aria-label="View all notifications in full page"
            >
              View all notifications
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    </>
  );
} 