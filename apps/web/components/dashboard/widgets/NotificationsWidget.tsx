'use client';

'use client';

import React, { useState, useEffect, useCallback, memo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Bell, AlertCircle, Clock, Info, Check, X, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useApiClient, type Notification } from '@/hooks/useApiClient'; // Use Notification type from hook

interface NotificationsWidgetProps {
  className?: string;
}

// The Notification interface is now imported from useApiClient

export const NotificationsWidget = memo(function NotificationsWidget({ className = '' }: NotificationsWidgetProps) {
  const {
    getNotifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    isAuthenticated,
    isLoadingSession
  } = useApiClient();

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentTab, setCurrentTab] = useState<'all' | 'unread'>('all');

  const fetchUserNotifications = useCallback(async () => {
    if (!isAuthenticated) return; // Don't fetch if not authenticated

    setIsLoading(true);
    setError(null);
    try {
      const data = await getNotifications({ unreadOnly: currentTab === 'unread', limit: 20 }); // Example limit
      if (data) {
        setNotifications(data);
      } else {
        setError("Failed to load notifications.");
        setNotifications([]); // Clear previous notifications on error
      }
    } catch (err: any) {
      console.error('Error fetching notifications:', err);
      setError(err.message || "An unexpected error occurred.");
      setNotifications([]);
    } finally {
      setIsLoading(false);
    }
  }, [getNotifications, currentTab, isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) { // Only fetch if authenticated
      fetchUserNotifications();
    } else if (!isLoadingSession) { // If session is loaded and not authenticated
        setIsLoading(false); // Stop loading, show empty state or login prompt potentially
        setNotifications([]);
    }
  }, [isAuthenticated, isLoadingSession, fetchUserNotifications]);

  // Function to format date string (example: "2 hours ago", "Yesterday", "Mar 10")
  // This is a placeholder; a more robust date formatting library might be used.
  const formatNotificationDate = (isoDateString: string): string => {
    const date = new Date(isoDateString);
    const now = new Date();
    const diffSeconds = Math.round((now.getTime() - date.getTime()) / 1000);
    const diffMinutes = Math.round(diffSeconds / 60);
    const diffHours = Math.round(diffMinutes / 60);

    if (diffSeconds < 60) return `${diffSeconds} ثانیه پیش`;
    if (diffMinutes < 60) return `${diffMinutes} دقیقه پیش`;
    if (diffHours < 24) return `${diffHours} ساعت پیش`;
    if (diffHours < 48) return 'دیروز';
    return date.toLocaleDateString('fa-IR', { month: 'short', day: 'numeric' });
  };


  const handleMarkAsRead = async (id: string) => {
    const result = await markNotificationAsRead(id);
    if (result?.success) {
      setNotifications(prev =>
        prev.map(notif =>
          notif.id === id ? { ...notif, isRead: true } : notif
        )
      );
      // Optionally, re-fetch if precise unread count from server is critical
      // fetchUserNotifications();
    } else {
      // Handle error (e.g., show a toast notification)
      console.error("Failed to mark notification as read");
    }
  };

  const handleMarkAllAsRead = async () => {
    const result = await markAllNotificationsAsRead();
    if (result?.success) {
      setNotifications(prev =>
        prev.map(notif => ({ ...notif, isRead: true }))
      );
      // fetchUserNotifications(); // Optionally re-fetch
    } else {
      console.error("Failed to mark all notifications as read");
    }
  };

  const handleDeleteNotification = async (id: string) => {
    // Backend for delete not implemented in this phase
    console.warn(`Delete notification (${id}) not yet implemented on backend.`);
    // Optimistically remove from UI for now, or disable delete button
    // setNotifications(prev => prev.filter(notif => notif.id !== id));
  };

  const filteredNotifications = currentTab === 'all'
    ? notifications
    : notifications.filter(notif => !notif.isRead);

  const unreadCount = notifications.filter(notif => !notif.isRead).length;

  const getIcon = (type: Notification['type']) => { // Use imported Notification type
    switch (type.toLowerCase()) { // Normalize type
      case 'info':
        return <Info className="h-4 w-4 text-blue-500" />;
      case 'warning':
        return <AlertCircle className="h-4 w-4 text-amber-500" />;
      case 'success':
        return <Check className="h-4 w-4 text-green-500" />;
      case 'error':
        return <X className="h-4 w-4 text-red-500" />;
      default: // Default icon for unknown types
        return <Bell className="h-4 w-4 text-gray-500" />;
    }
  };

  if (isLoadingSession) {
    return (
      <Card className={`h-full flex justify-center items-center ${className}`}>
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </Card>
    );
  }

  return (
    <Card className={`h-full flex flex-col ${className}`}>
      <CardHeader className="pb-2">
        <div className="flex justify-between items-center">
          <CardTitle className="text-lg font-semibold flex items-center">
            <Bell className="mr-2 h-5 w-5" />
            اعلان‌ها
            {unreadCount > 0 && (
              <Badge className="mr-2 bg-primary text-primary-foreground">
                {unreadCount}
              </Badge>
            )}
          </CardTitle>
          {unreadCount > 0 && notifications.length > 0 && ( // Show only if there are unread items
            <Button variant="ghost" size="sm" onClick={handleMarkAllAsRead} disabled={isLoading}>
              خواندن همه
            </Button>
          )}
        </div>
        <Tabs value={currentTab} onValueChange={(value) => setCurrentTab(value as 'all' | 'unread')} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="all">همه</TabsTrigger>
            <TabsTrigger value="unread">
              خوانده نشده
              {unreadCount > 0 && (
                <span className="mr-2 text-xs bg-primary text-primary-foreground rounded-full px-1.5 py-0.5">
                  {unreadCount}
                </span>
              )}
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </CardHeader>
      <CardContent className="p-0 overflow-y-auto flex-grow"> {/* Use flex-grow for scrollable area */}
        {isLoading ? (
          <div className="flex justify-center items-center h-[200px]">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : error ? (
            <div className="text-center py-12 text-red-500">
                <AlertCircle className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p>{error}</p>
            </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Bell className="h-12 w-12 mx-auto mb-3 opacity-20" />
            <p>{currentTab === 'unread' ? 'هیچ اعلان خوانده نشده‌ای ندارید' : 'هیچ اعلانی وجود ندارد'}</p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {filteredNotifications.map((notification) => (
              <li 
                key={notification.id} 
                className={`p-3 hover:bg-muted/30 ${!notification.isRead ? 'bg-muted/10' : ''}`}
              >
                <div className="flex items-start">
                  <div className="flex-shrink-0 mt-0.5 mr-2">
                    {getIcon(notification.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center">
                      <p className="text-sm font-medium truncate" title={notification.title}>
                        {notification.title}
                      </p>
                      <span className="text-xs text-muted-foreground flex items-center flex-shrink-0 ml-2">
                        <Clock className="inline h-3 w-3 ml-1" /> {/* Corrected icon side */}
                        {formatNotificationDate(notification.date)}
                      </span>
                    </div>
                    <p className="text-xs mt-1 text-muted-foreground">
                      {notification.message}
                    </p>
                  </div>
                  <div className="ml-2 flex flex-col space-y-1 items-center">
                    {!notification.isRead && (
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-6 w-6"
                        title="Mark as read"
                        onClick={() => handleMarkAsRead(notification.id)}
                        disabled={isLoading}
                      >
                        <Check className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    {/* Delete button is hidden for now as per subtask requirements */}
                    {/*
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-6 w-6"
                      title="Delete notification"
                      onClick={() => handleDeleteNotification(notification.id)}
                      disabled={isLoading}
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                    */}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
});
