"use client";

import { useState } from 'react';
import { Bell, ChevronLeft, ChevronRight, Check, CheckCheck, Trash2, ExternalLink, AlertTriangle, Info, AlertCircle, CheckCircle } from 'lucide-react';
import { useNotifications } from '../../../hooks/useNotifications';
import Link from 'next/link';
import { format, formatDistanceToNow } from 'date-fns';
import { faIR } from 'date-fns/locale';

// Define notification type
interface Notification {
  id: string;
  title: string;
  message: string;
  type: string;
  read: boolean;
  created_at: string;
  action_url?: string;
}

// Date formatting component using date-fns
interface FormattedDateProps {
  dateString: string;
  showRelative?: boolean;
  showFull?: boolean;
  className?: string;
}

const FormattedDate = ({ dateString, showRelative = true, showFull = true, className = '' }: FormattedDateProps) => {
  const date = new Date(dateString);
  const isValid = !isNaN(date.getTime());
  
  if (!isValid) return <span className={className}>تاریخ نامعتبر</span>;
  
  const relativeTime = formatDistanceToNow(date, { addSuffix: true, locale: faIR });
  const fullDate = format(date, 'yyyy/MM/dd HH:mm', { locale: faIR });
  
  return (
    <span className={className} title={showFull ? fullDate : undefined}>
      {showRelative && relativeTime}
      {showRelative && showFull && ' - '}
      {showFull && fullDate}
    </span>
  );
};

export default function NotificationsPage() {
  const { 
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
    deleteNotification
  } = useNotifications(false);

  const [selectedNotification, setSelectedNotification] = useState<string | null>(null);

  // Function to get icon based on notification type
  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'success':
        return <CheckCircle className="w-6 h-6 text-green-500" />;
      case 'warning':
        return <AlertTriangle className="w-6 h-6 text-amber-500" />;
      case 'error':
        return <AlertCircle className="w-6 h-6 text-red-500" />;
      case 'price':
        return <Bell className="w-6 h-6 text-blue-500" />;
      case 'order':
        return <ExternalLink className="w-6 h-6 text-purple-500" />;
      default:
        return <Info className="w-6 h-6 text-blue-400" />;
    }
  };

  // Handle clicking on a notification
  const handleNotificationClick = (id: string) => {
    // Mark as read if it's not already
    const notification = notifications.find((n: Notification) => n.id === id);
    if (notification && !notification.read) {
      markAsRead(id);
    }
    
    // Toggle selected notification
    setSelectedNotification(prev => prev === id ? null : id);
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">اعلان‌ها</h1>
        <p className="text-gray-600">
          آخرین اعلان‌ها و اطلاعیه‌های مربوط به حساب شما
        </p>
      </div>

      {/* Filter and actions */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-6">
        <div className="p-4 flex flex-col md:flex-row justify-between items-center gap-4 border-b border-gray-100">
          {/* Toggle showing unread only */}
          <div className="flex items-center">
            <button
              onClick={() => setUnreadOnly(!unreadOnly)}
              className={`flex items-center space-x-2 space-x-reverse px-4 py-2 rounded-md ${
                unreadOnly 
                  ? 'bg-primary/10 text-primary'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <Bell className="w-4 h-4 ml-1" />
              <span>{unreadOnly ? 'مشاهده همه' : 'فقط خوانده نشده‌ها'}</span>
            </button>
            
            <span className="mx-3 text-sm text-gray-500">
              {unreadCount} اعلان خوانده نشده از {totalCount} اعلان
            </span>
          </div>
          
          {/* Mark all as read button */}
          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="flex items-center px-4 py-2 text-sm text-primary hover:bg-primary/5 rounded-md transition"
            >
              <CheckCheck className="w-4 h-4 ml-1" />
              علامت‌گذاری همه به عنوان خوانده شده
            </button>
          )}
        </div>
      </div>

      {/* Notifications list */}
      {isLoading ? (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
          <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-gray-500">در حال بارگذاری اعلان‌ها...</p>
        </div>
      ) : error ? (
        <div className="bg-red-50 rounded-lg border border-red-200 p-4 text-center">
          <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-2" />
          <p className="text-red-600">{error}</p>
          <button 
            onClick={() => window.location.reload()}
            className="mt-2 text-primary hover:underline"
          >
            تلاش مجدد
          </button>
        </div>
      ) : notifications.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
          <Bell className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium mb-1">هیچ اعلانی وجود ندارد</h3>
          <p className="text-gray-500">
            {unreadOnly 
              ? 'همه اعلان‌های شما خوانده شده‌اند'
              : 'هیچ اعلانی برای نمایش وجود ندارد'
            }
          </p>
          {unreadOnly && (
            <button
              onClick={() => setUnreadOnly(false)}
              className="mt-4 text-primary hover:underline"
            >
              مشاهده همه اعلان‌ها
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 divide-y divide-gray-100">
          {notifications.map((notification: Notification) => {
            const isSelected = selectedNotification === notification.id;
            
            return (
              <div 
                key={notification.id}
                className={`${!notification.read ? 'bg-blue-50/50' : ''} hover:bg-gray-50 transition duration-150`}
              >
                <div 
                  className="p-4 cursor-pointer"
                  onClick={() => handleNotificationClick(notification.id)}
                >
                  <div className="flex items-start">
                    <div className="flex-shrink-0 ml-4">
                      {getNotificationIcon(notification.type)}
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-start">
                        <h3 className={`text-base font-medium ${!notification.read ? 'text-gray-900' : 'text-gray-700'}`}>
                          {notification.title}
                        </h3>
                        <FormattedDate 
                          dateString={notification.created_at} 
                          showFull={false} 
                          className="text-xs text-gray-500"
                        />
                      </div>
                      <p className={`mt-1 text-sm ${!notification.read ? 'text-gray-700' : 'text-gray-500'}`}>
                        {isSelected ? notification.message : notification.message.length > 100 ? `${notification.message.substring(0, 100)}...` : notification.message}
                      </p>
                      
                      {/* Action buttons */}
                      <div className={`mt-3 flex items-center justify-between ${isSelected ? '' : 'hidden'}`}>
                        <div className="flex items-center space-x-3 space-x-reverse">
                          {!notification.read && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                markAsRead(notification.id);
                              }}
                              className="text-xs flex items-center text-primary hover:text-primary/80"
                            >
                              <Check className="w-3.5 h-3.5 ml-1" />
                              علامت‌گذاری به عنوان خوانده شده
                            </button>
                          )}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteNotification(notification.id);
                            }}
                            className="text-xs flex items-center text-red-600 hover:text-red-800"
                          >
                            <Trash2 className="w-3.5 h-3.5 ml-1" />
                            حذف
                          </button>
                        </div>
                        
                        {notification.action_url && (
                          <Link href={notification.action_url} className="text-xs text-primary hover:underline flex items-center">
                            مشاهده جزئیات
                            <ExternalLink className="w-3.5 h-3.5 mr-1" />
                          </Link>
                        )}
                      </div>
                      
                      {/* Show full date on expanded view */}
                      {isSelected && (
                        <div className="mt-3 text-xs text-gray-500">
                          <FormattedDate dateString={notification.created_at} showRelative={false} />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {!isLoading && notifications.length > 0 && totalCount > pageSize && (
        <div className="mt-6 flex justify-center items-center">
          <button
            onClick={() => setPage(Math.max(1, page - 1))}
            disabled={page <= 1}
            className={`p-2 rounded-md ${
              page <= 1 
                ? 'text-gray-400 cursor-not-allowed' 
                : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          
          <span className="mx-4 text-sm text-gray-600">
            صفحه {page} از {Math.ceil(totalCount / pageSize)}
          </span>
          
          <button
            onClick={() => setPage(Math.min(Math.ceil(totalCount / pageSize), page + 1))}
            disabled={page >= Math.ceil(totalCount / pageSize)}
            className={`p-2 rounded-md ${
              page >= Math.ceil(totalCount / pageSize)
                ? 'text-gray-400 cursor-not-allowed' 
                : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
  );
}
