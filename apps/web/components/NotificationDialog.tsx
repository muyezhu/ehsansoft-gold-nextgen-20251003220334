"use client";

import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../hooks/useAuth';
import { BellIcon, CheckCircleIcon, ExclamationCircleIcon, InformationCircleIcon, ShieldCheckIcon, BanknotesIcon, XMarkIcon } from '../components/ui/icons';
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { createFocusTrap, isActivationKey } from '../lib/a11y-utils';

// Notification type definition
interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error' | 'transaction' | 'security';
  read: boolean;
  timestamp: string;
}

export function NotificationDialog() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const { user, getToken } = useAuth();
  const sseRef = useRef<EventSource | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const triggerButtonRef = useRef<HTMLButtonElement>(null);
  const focusTrapRef = useRef<ReturnType<typeof createFocusTrap> | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const markAllAsReadButtonRef = useRef<HTMLButtonElement>(null);

  // Function to fetch notifications
  const fetchNotifications = async () => {
    try {
      // In a real implementation, this would fetch from an API
      // For now, we're using mock data
      const mockNotifications: Notification[] = [
        {
          id: '1',
          title: 'ارتقای امنیت',
          message: 'لطفا احراز هویت دو مرحله‌ای را فعال کنید',
          type: 'security',
          read: false,
          timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString() // 30 minutes ago
        },
        {
          id: '2',
          title: 'تراکنش موفق',
          message: 'خرید ۱ گرم طلا با موفقیت انجام شد',
          type: 'transaction',
          read: true,
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString() // 2 hours ago
        },
        {
          id: '3',
          title: 'تخفیف ویژه',
          message: 'کارمزد معاملات به مدت ۲۴ ساعت نیم درصد کاهش یافت',
          type: 'info',
          read: false,
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString() // 12 hours ago
        }
      ];

      setNotifications(mockNotifications);
      const newUnreadCount = mockNotifications.filter(n => !n.read).length;
      setUnreadCount(newUnreadCount);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  };

  // Effect to fetch notifications on mount and setup SSE connection
  useEffect(() => {
    if (user) {
      fetchNotifications();
      setupSSEConnection();
    }

    return () => {
      if (sseRef.current) {
        sseRef.current.close();
      }
    };
  }, [user]);

  // Setup Server-Sent Events connection
  const setupSSEConnection = async () => {
    try {
      const token = await getToken();
      
      // Close existing connection if any
      if (sseRef.current) {
        sseRef.current.close();
      }

      // In a real implementation, this would connect to an actual SSE endpoint
      // For demonstration, we're just simulating this behavior
      console.log('SSE connection would be established with token:', token);
      
      // Instead of actual SSE, simulate receiving a notification after 5 seconds
      setTimeout(() => {
        const newNotification: Notification = {
          id: Date.now().toString(),
          title: 'تغییر قیمت',
          message: 'قیمت طلا به بالاترین حد خود در ماه جاری رسید',
          type: 'info',
          read: false,
          timestamp: new Date().toISOString()
        };
        
        setNotifications(prev => [newNotification, ...prev]);
        setUnreadCount(prev => prev + 1);
      }, 5000);
      
      // Simulate security alert after 10 seconds
      setTimeout(() => {
        const newNotification: Notification = {
          id: (Date.now() + 1).toString(),
          title: 'هشدار امنیتی',
          message: 'یک ورود غیرمعمول از آدرس IP جدید شناسایی شد',
          type: 'security',
          read: false,
          timestamp: new Date().toISOString()
        };
        
        setNotifications(prev => [newNotification, ...prev]);
        setUnreadCount(prev => prev + 1);
      }, 10000);
      
    } catch (error) {
      console.error('Error setting up SSE connection:', error);
    }
  };

  // Function to mark notification as read
  const markAsRead = (id: string) => {
    setNotifications(prev => 
      prev.map(notification => 
        notification.id === id 
          ? { ...notification, read: true } 
          : notification
      )
    );
    
    // Update unread count
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  // Function to mark all notifications as read
  const markAllAsRead = () => {
    setNotifications(prev => 
      prev.map(notification => ({ ...notification, read: true }))
    );
    setUnreadCount(0);
  };

  // Handle click outside to close dialog
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dialogRef.current && !dialogRef.current.contains(event.target as Node) && isOpen) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  // Focus management and Escape key handling
  useEffect(() => {
    if (isOpen) {
      if (dialogRef.current) {
        focusTrapRef.current = createFocusTrap(dialogRef.current);
        focusTrapRef.current.activate();
        // Focus on the close button or mark all as read button if available
        if (closeButtonRef.current) {
          closeButtonRef.current.focus();
        } else if (markAllAsReadButtonRef.current) {
          markAllAsReadButtonRef.current.focus();
        }
      }

      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          setIsOpen(false);
        }
      };
      document.addEventListener('keydown', handleKeyDown);
      return () => {
        document.removeEventListener('keydown', handleKeyDown);
        if (focusTrapRef.current) {
          focusTrapRef.current.deactivate();
        }
        if (triggerButtonRef.current) {
          triggerButtonRef.current.focus();
        }
      };
    }
  }, [isOpen]);

  // Get icon based on notification type
  const getNotificationIcon = (type: Notification['type']) => {
    const commonProps = { className: "h-5 w-5", "aria-hidden": "true" };
    switch (type) {
      case 'info':
        return <InformationCircleIcon {...commonProps} />;
      case 'success':
        return <CheckCircleIcon {...commonProps} />;
      case 'warning':
        return <ExclamationCircleIcon {...commonProps} />;
      case 'error':
        return <ExclamationCircleIcon {...commonProps} />;
      case 'transaction':
        return <BanknotesIcon {...commonProps} />;
      case 'security':
        return <ShieldCheckIcon {...commonProps} />;
      default:
        return <InformationCircleIcon {...commonProps} />;
    }
  };

  // Format timestamp to relative time (e.g., "2 hours ago")
  const formatRelativeTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffSeconds = Math.floor(diffMs / 1000);
    const diffMinutes = Math.floor(diffSeconds / 60);
    const diffHours = Math.floor(diffMinutes / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffSeconds < 60) {
      return 'چند لحظه پیش';
    } else if (diffMinutes < 60) {
      return `${diffMinutes} دقیقه پیش`;
    } else if (diffHours < 24) {
      return `${diffHours} ساعت پیش`;
    } else {
      return `${diffDays} روز پیش`;
    }
  };

  return (
    <div className="relative">
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <button
            // onClick={() => setIsOpen(!isOpen)} // Handled by PopoverTrigger
            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 relative"
            aria-label="اعلان‌ها"
          >
            <BellIcon className="h-6 w-6" />
            {unreadCount > 0 && (
              <span className="absolute top-0 right-0 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-red-100 bg-red-500 rounded-full">
                {unreadCount}
              </span>
            )}
          </button>
        </PopoverTrigger>
        <PopoverContent
          // ref={dialogRef} // No longer needed
          className="w-80 md:w-96 bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-hidden z-50 border border-gray-200 dark:border-gray-700 p-0" // Added p-0
          // Remove absolute positioning, mt-2 etc. as Popover handles positioning

      {/* Notification Bell Button */}
      <button
        ref={triggerButtonRef}
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 relative"
        aria-label="اعلان‌ها"
        aria-expanded={isOpen}
        aria-controls="notification-dialog-content"
      >
        <BellIcon className="h-6 w-6" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-red-100 bg-red-500 rounded-full">
            {unreadCount}
          </span>
        )}
      </button>

      {/* Notification Dialog */}
      {isOpen && (
        <div
          id="notification-dialog-content"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dialog-title"
          ref={dialogRef}
          className="absolute right-0 mt-2 w-80 md:w-96 bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-hidden z-50 border border-gray-200 dark:border-gray-700"
        >
          <div className="flex justify-between items-center p-4 border-b border-gray-200 dark:border-gray-700">
            <h3 id="dialog-title" className="text-lg font-semibold">اعلان‌ها</h3>
            <div className="flex space-x-2">
              {unreadCount > 0 && (
                <button
                  ref={markAllAsReadButtonRef}
                  onClick={markAllAsRead}
                  className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
                >
                  خواندن همه
                </button>
              )}
              <button
                ref={closeButtonRef}
                onClick={() => setIsOpen(false)}
                className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                aria-label="بستن"
              >
                <XMarkIcon className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-4 text-center text-gray-500 dark:text-gray-400">
                هیچ اعلانی وجود ندارد
              </div>
            ) : (
              <ul>
                {notifications.map((notification) => (
                  <li
                    key={notification.id}
                    role="button"
                    tabIndex={0}
                    className={`p-4 border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      !notification.read ? 'bg-blue-50 dark:bg-blue-900/20' : ''
                    }`}
                    onClick={() => markAsRead(notification.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        markAsRead(notification.id);
                      }
                    }}

                    className={`border-b border-gray-100 dark:border-gray-700 ${
                      !notification.read ? 'bg-blue-50 dark:bg-blue-900/20' : ''
                    }`}
                  >
                    <button
                      onClick={() => markAsRead(notification.id)}
                      onKeyDown={(e) => {
                        if (isActivationKey(e.key)) {
                          markAsRead(notification.id);
                        }
                      }}
                      className={`w-full text-right p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-150`}
                    >
                      <div className="flex">
                        <div className="flex-shrink-0 mr-3">
                          {getNotificationIcon(notification.type)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                            {notification.title}
                          </p>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            {notification.message}
                          </p>
                          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                            {formatRelativeTime(notification.timestamp)}
                          </p>
                        </div>
                        {!notification.read && (
                          <div className="flex-shrink-0 ml-2">
                            <div className="w-2 h-2 bg-blue-500 rounded-full" aria-hidden="true"></div>
                          </div>
                        )}
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="p-3 border-t border-gray-200 dark:border-gray-700">
            <button
              onClick={() => {
                console.log('View all notifications');
                setIsOpen(false); // Close popover when clicking this button
              }}

              className="w-full py-2 px-4 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors duration-200"
            >
              مشاهده همه اعلان‌ها
            </button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}