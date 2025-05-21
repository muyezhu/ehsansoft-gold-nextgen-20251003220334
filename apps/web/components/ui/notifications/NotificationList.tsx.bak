'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Notification, 
  NotificationGroup,
  NotificationStatus 
} from '@/lib/notifications/types';
import { notificationService } from '@/lib/notifications/service';
import { 
  Loader2, 
  Check, 
  Archive, 
  Trash2, 
  ExternalLink,
  Bell
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

interface NotificationListProps {
  maxHeight?: number;
  emptyMessage?: string;
  showAllNotifications?: boolean;
  limit?: number;
  onNotificationClick?: (notification: Notification) => void;
}

export function NotificationList({
  maxHeight = 400,
  emptyMessage = "No notifications yet",
  showAllNotifications = false,
  limit = 10,
  onNotificationClick
}: NotificationListProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [groupedNotifications, setGroupedNotifications] = useState<NotificationGroup[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  
  // Fetch notifications
  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        setIsLoading(true);
        setError(null);
        
        // Fetch notifications with filter if not showing all
        const filter = !showAllNotifications ? {
          status: [NotificationStatus.UNREAD],
          limit
        } : { limit };
        
        const response = await notificationService.getNotifications(filter);
        setNotifications(response.notifications);
      } catch (err) {
        console.error('Failed to fetch notifications:', err);
        setError('Failed to load notifications');
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchNotifications();
  }, [showAllNotifications, limit]);
  
  // Group notifications by date
  useEffect(() => {
    if (!notifications.length) {
      setGroupedNotifications([]);
      return;
    }
    
    const groups: Record<string, Notification[]> = {};
    
    notifications.forEach(notification => {
      const date = new Date(notification.createdAt);
      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      
      let dateKey: string;
      
      if (date.toDateString() === today.toDateString()) {
        dateKey = 'Today';
      } else if (date.toDateString() === yesterday.toDateString()) {
        dateKey = 'Yesterday';
      } else {
        // Format date as "MM/DD/YYYY"
        dateKey = date.toLocaleDateString();
      }
      
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      
      groups[dateKey].push(notification);
    });
    
    // Convert to array and sort by date (newest first)
    const groupedArray = Object.keys(groups).map(date => ({
      date,
      notifications: groups[date]
    }));
    
    // Sort dates with "Today" and "Yesterday" at the top
    groupedArray.sort((a, b) => {
      if (a.date === 'Today') return -1;
      if (b.date === 'Today') return 1;
      if (a.date === 'Yesterday') return -1;
      if (b.date === 'Yesterday') return 1;
      
      // For other dates, compare as dates (newest first)
      const dateA = new Date(a.date);
      const dateB = new Date(b.date);
      return dateB.getTime() - dateA.getTime();
    });
    
    setGroupedNotifications(groupedArray);
  }, [notifications]);
  
  // Handle marking notification as read
  const handleMarkAsRead = async (notification: Notification, e: React.MouseEvent) => {
    e.stopPropagation();
    
    if (notification.status === NotificationStatus.READ) return;
    
    try {
      const updatedNotification = await notificationService.markAsRead(notification.id);
      
      // Update notifications list
      setNotifications(prev => 
        prev.map(n => 
          n.id === notification.id ? updatedNotification : n
        )
      );
      
      // Dispatch a custom event to notify other components
      const event = new CustomEvent('notificationRead', {
        detail: { notificationId: notification.id }
      });
      window.dispatchEvent(event);
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  };
  
  // Handle archiving notification
  const handleArchive = async (notification: Notification, e: React.MouseEvent) => {
    e.stopPropagation();
    
    try {
      await notificationService.archiveNotification(notification.id);
      
      // Remove from list
      setNotifications(prev => 
        prev.filter(n => n.id !== notification.id)
      );
    } catch (error) {
      console.error('Failed to archive notification:', error);
    }
  };
  
  // Handle deleting notification
  const handleDelete = async (notification: Notification, e: React.MouseEvent) => {
    e.stopPropagation();
    
    try {
      await notificationService.deleteNotification(notification.id);
      
      // Remove from list
      setNotifications(prev => 
        prev.filter(n => n.id !== notification.id)
      );
    } catch (error) {
      console.error('Failed to delete notification:', error);
    }
  };
  
  // Handle notification click
  const handleNotificationClick = (notification: Notification) => {
    // Mark as read if unread
    if (notification.status === NotificationStatus.UNREAD) {
      notificationService.markAsRead(notification.id)
        .then(() => {
          // Update local state
          setNotifications(prev => 
            prev.map(n => 
              n.id === notification.id 
                ? { ...n, status: NotificationStatus.READ } 
                : n
            )
          );
          
          // Dispatch a custom event to notify other components (like NotificationBell)
          // that a notification has been read
          const event = new CustomEvent('notificationRead', {
            detail: { notificationId: notification.id }
          });
          window.dispatchEvent(event);
        })
        .catch(error => {
          console.error('Failed to mark notification as read:', error);
        });
    }
    
    // Navigate if link exists
    if (notification.link) {
      router.push(notification.link);
    }
    
    // Call parent handler if provided
    if (onNotificationClick) {
      onNotificationClick(notification);
    }
  };
  
  // Render loading state
  if (isLoading) {
    return (
      <div 
        className="overflow-y-auto"
        style={{ maxHeight: `${maxHeight}px` }}
      >
        {[1, 2, 3].map((_, index) => (
          <div key={index} className="p-4 border-b">
            <div className="flex items-start gap-3">
              <Skeleton className="h-8 w-8 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }
  
  // Render error state
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-6 text-center text-muted-foreground">
        <p>{error}</p>
        <Button 
          variant="outline" 
          size="sm" 
          className="mt-2"
          onClick={() => window.location.reload()}
        >
          Try again
        </Button>
      </div>
    );
  }
  
  // Render empty state
  if (notifications.length === 0) {
    return (
      <div 
        className="flex flex-col items-center justify-center p-10 text-center text-muted-foreground"
        style={{ maxHeight: `${maxHeight}px` }}
      >
        <Bell className="h-8 w-8 mb-3 text-muted-foreground/50" />
        <p>{emptyMessage}</p>
      </div>
    );
  }
  
  // Render notifications grouped by date
  return (
    <div 
      className="overflow-y-auto" 
      style={{ maxHeight: `${maxHeight}px` }}
    >
      {groupedNotifications.map(group => (
        <div key={group.date}>
          <div className="sticky top-0 bg-muted/80 backdrop-blur-sm p-2 text-xs font-medium text-muted-foreground">
            {group.date}
          </div>
          {group.notifications.map(notification => (
            <div 
              key={notification.id}
              className={cn(
                "p-4 border-b hover:bg-muted/50 cursor-pointer transition-colors",
                notification.status === NotificationStatus.UNREAD && "bg-muted/30"
              )}
              onClick={() => handleNotificationClick(notification)}
            >
              <div className="flex justify-between gap-2">
                <h4 className="text-sm font-medium">
                  {notification.title}
                </h4>
                <div className="flex items-center gap-1 flex-shrink-0">
                  {notification.status === NotificationStatus.UNREAD && (
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-6 w-6"
                      onClick={(e) => handleMarkAsRead(notification, e)}
                      title="Mark as read"
                    >
                      <Check className="h-3 w-3" />
                    </Button>
                  )}
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-6 w-6"
                    onClick={(e) => handleArchive(notification, e)}
                    title="Archive"
                  >
                    <Archive className="h-3 w-3" />
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-6 w-6 text-destructive"
                    onClick={(e) => handleDelete(notification, e)}
                    title="Delete"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                {notification.content}
              </p>
              {notification.link && (
                <div className="mt-2 flex items-center text-xs text-primary">
                  <ExternalLink className="h-3 w-3 mr-1" />
                  {notification.link.replace(/^(https?:\/\/)?(www\.)?/, '').substring(0, 30)}
                  {notification.link.length > 30 && '...'}
                </div>
              )}
              <div className="mt-2 flex items-center justify-between">
                <span className="text-xs text-muted-foreground">
                  {new Date(notification.createdAt).toLocaleTimeString([], { 
                    hour: '2-digit', 
                    minute: '2-digit' 
                  })}
                </span>
                {notification.priority === 'high' && (
                  <span className="bg-amber-100 text-amber-800 text-xs rounded px-1.5 py-0.5">
                    Important
                  </span>
                )}
                {notification.priority === 'urgent' && (
                  <span className="bg-red-100 text-red-800 text-xs rounded px-1.5 py-0.5">
                    Urgent
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
} 