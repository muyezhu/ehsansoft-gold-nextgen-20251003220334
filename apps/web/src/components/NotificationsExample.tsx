'use client';

import React, { useState, useEffect } from 'react';
import { useNotificationUpdates } from '../lib/contexts/websocket';
import type { NotificationMessage } from '../lib/services/websocket';

/**
 * Example component showing how to use WebSocket for real-time notifications
 */
export function NotificationsExample() {
  const [notifications, setNotifications] = useState<NotificationMessage[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);

  // Use the notification updates WebSocket hook
  const {
    isConnected,
    isConnecting,
    connect,
    disconnect,
    connectionState,
    latestMessage
  } = useNotificationUpdates(
    // Message handler callback
    (message) => {
      if (message.type === 'notification') {
        const notificationMsg = message as NotificationMessage;
        
        // Add notification to state
        setNotifications(prev => [notificationMsg, ...prev].slice(0, 10)); // Keep only the last 10
      }
    },
    // Auto-connect when component mounts
    true
  );

  // Get notification icon based on level
  const getNotificationIcon = (level: string) => {
    switch (level) {
      case 'info':
        return (
          <svg className="w-5 h-5 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
      case 'warning':
        return (
          <svg className="w-5 h-5 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        );
      case 'error':
        return (
          <svg className="w-5 h-5 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
      case 'success':
        return (
          <svg className="w-5 h-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
      default:
        return (
          <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
        );
    }
  };

  // Format timestamp
  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString();
  };

  return (
    <div className="bg-white rounded-md shadow-md p-4 max-w-md mx-auto">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">اعلان‌ها</h2>
        
        <div className="flex items-center">
          {isConnected ? (
            <span className="inline-block w-2 h-2 rounded-full bg-green-500 mr-2"></span>
          ) : isConnecting ? (
            <span className="inline-block w-2 h-2 rounded-full bg-yellow-500 mr-2"></span>
          ) : (
            <span className="inline-block w-2 h-2 rounded-full bg-red-500 mr-2"></span>
          )}
          
          <span className="text-sm text-gray-500">
            {isConnected ? 'متصل' : isConnecting ? 'در حال اتصال...' : 'قطع'}
          </span>
          
          <button
            onClick={() => isConnected ? disconnect() : connect()}
            className="ml-2 px-2 py-1 text-xs rounded bg-gray-100 hover:bg-gray-200"
          >
            {isConnected ? 'قطع اتصال' : 'اتصال'}
          </button>
        </div>
      </div>
      
      {notifications.length > 0 ? (
        <div className="space-y-3">
          {notifications.map((notification, index) => (
            <div key={index} className="flex items-start p-3 border border-gray-100 rounded-md hover:bg-gray-50">
              <div className="flex-shrink-0 mr-3">
                {getNotificationIcon(notification.level)}
              </div>
              <div className="flex-1">
                <div className="flex justify-between">
                  <h3 className="font-medium">{notification.title}</h3>
                  <span className="text-xs text-gray-500">{formatTime(notification.timestamp)}</span>
                </div>
                <p className="text-sm text-gray-600 mt-1">{notification.message}</p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-8 text-gray-500">
          <svg className="w-12 h-12 mx-auto mb-4 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
          <p>هیچ اعلانی وجود ندارد</p>
        </div>
      )}
      
      <div className="mt-4">
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="text-sm text-blue-500 hover:underline focus:outline-none"
        >
          {isExpanded ? 'مخفی کردن جزئیات' : 'نمایش جزئیات اتصال'}
        </button>
        
        {isExpanded && (
          <div className="mt-2 p-3 bg-gray-50 rounded text-xs">
            <p>وضعیت اتصال: {connectionState}</p>
            <p className="mt-1">آخرین پیام دریافتی:</p>
            <pre className="mt-1 p-2 bg-gray-100 rounded overflow-x-auto">
              {latestMessage ? JSON.stringify(latestMessage, null, 2) : 'هیچ پیامی دریافت نشده است'}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
} 