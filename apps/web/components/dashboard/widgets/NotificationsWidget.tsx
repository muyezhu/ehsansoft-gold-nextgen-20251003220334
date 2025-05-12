'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Bell, AlertCircle, Clock, Info, Check, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface NotificationsWidgetProps {
  className?: string;
}

interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'error';
  date: string;
  isRead: boolean;
}

export function NotificationsWidget({ className = '' }: NotificationsWidgetProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentTab, setCurrentTab] = useState<'all' | 'unread'>('all');

  useEffect(() => {
    async function fetchNotifications() {
      setLoading(true);
      try {
        // In a real implementation, this would be an API call
        // const response = await fetch('/api/notifications');
        // const data = await response.json();
        
        // For now, using mock data
        setTimeout(() => {
          setNotifications(getMockNotifications());
          setLoading(false);
        }, 800);
      } catch (error) {
        console.error('Error fetching notifications:', error);
        setLoading(false);
      }
    }
    
    fetchNotifications();
  }, []);

  const getMockNotifications = (): Notification[] => {
    return [
      {
        id: '1',
        title: 'سپرده ریالی شما واریز شد',
        message: 'مبلغ ۱۰,۰۰۰,۰۰۰ ریال به کیف پول شما واریز شد',
        type: 'success',
        date: '۵ دقیقه پیش',
        isRead: false
      },
      {
        id: '2',
        title: 'قیمت طلا افزایش یافت',
        message: 'قیمت طلا در ۲۴ ساعت گذشته ۳.۸٪ افزایش یافته است',
        type: 'info',
        date: '۲ ساعت پیش',
        isRead: false
      },
      {
        id: '3',
        title: 'سفارش شما در حال پردازش است',
        message: 'سفارش خرید شما با کد TGP-12345 در حال پردازش است',
        type: 'info',
        date: '۵ ساعت پیش',
        isRead: true
      },
      {
        id: '4',
        title: 'کارمزد تراکنش',
        message: 'کارمزد تراکنش اخیر شما محاسبه و کسر گردید',
        type: 'info',
        date: 'دیروز',
        isRead: true
      },
      {
        id: '5',
        title: 'هشدار امنیتی',
        message: 'ورود به حساب کاربری شما از یک دستگاه جدید انجام شد',
        type: 'warning',
        date: '۲ روز پیش',
        isRead: true
      }
    ];
  };

  const markAsRead = (id: string) => {
    setNotifications(prev => 
      prev.map(notif => 
        notif.id === id ? { ...notif, isRead: true } : notif
      )
    );
  };

  const markAllAsRead = () => {
    setNotifications(prev => 
      prev.map(notif => ({ ...notif, isRead: true }))
    );
  };

  const deleteNotification = (id: string) => {
    setNotifications(prev => prev.filter(notif => notif.id !== id));
  };

  const filteredNotifications = currentTab === 'all'
    ? notifications
    : notifications.filter(notif => !notif.isRead);

  const unreadCount = notifications.filter(notif => !notif.isRead).length;

  const getIcon = (type: 'info' | 'warning' | 'success' | 'error') => {
    switch (type) {
      case 'info':
        return <Info className="h-4 w-4 text-blue-500" />;
      case 'warning':
        return <AlertCircle className="h-4 w-4 text-amber-500" />;
      case 'success':
        return <Check className="h-4 w-4 text-green-500" />;
      case 'error':
        return <X className="h-4 w-4 text-red-500" />;
    }
  };

  return (
    <Card className={`h-full ${className}`}>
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
          {unreadCount > 0 && (
            <Button variant="ghost" size="sm" onClick={markAllAsRead}>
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
      <CardContent className="p-0 overflow-auto max-h-[calc(100%-80px)]">
        {loading ? (
          <div className="flex justify-center items-center h-[200px]">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Bell className="h-12 w-12 mx-auto mb-3 opacity-20" />
            <p>هیچ اعلانی وجود ندارد</p>
          </div>
        ) : (
          <ul className="divide-y">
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
                    <div className="flex justify-between">
                      <p className="text-sm font-medium">
                        {notification.title}
                      </p>
                      <span className="text-xs text-muted-foreground flex items-center">
                        <Clock className="inline h-3 w-3 mr-1" />
                        {notification.date}
                      </span>
                    </div>
                    <p className="text-xs mt-1 text-muted-foreground">
                      {notification.message}
                    </p>
                  </div>
                  <div className="ml-2 flex flex-col space-y-1">
                    {!notification.isRead && (
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-6 w-6"
                        onClick={() => markAsRead(notification.id)}
                      >
                        <Check className="h-3 w-3" />
                      </Button>
                    )}
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-6 w-6"
                      onClick={() => deleteNotification(notification.id)}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
} 