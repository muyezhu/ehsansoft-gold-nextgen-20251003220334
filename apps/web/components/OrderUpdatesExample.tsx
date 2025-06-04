'use client';

import React, { useState, useEffect } from 'react';
import { useOrderUpdates } from '../lib/contexts/websocket';
import type { OrderMessage } from '../lib/services/websocket';

/**
 * Example component showing how to use WebSocket for real-time order updates
 */
export function OrderUpdatesExample() {
  const [orders, setOrders] = useState<OrderMessage[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);

  // Use the order updates WebSocket hook
  const {
    isConnected,
    isConnecting,
    connect,
    disconnect,
    connectionState,
    latestMessage
  } = useOrderUpdates(
    // Message handler callback
    (message) => {
      if (message.type === 'order') {
        const orderMsg = message as OrderMessage;
        
        // Update orders list
        setOrders(prev => {
          // Check if we already have this order
          const existingIndex = prev.findIndex(o => o.order_id === orderMsg.order_id);
          
          if (existingIndex >= 0) {
            // Update existing order
            const newOrders = [...prev];
            newOrders[existingIndex] = orderMsg;
            return newOrders;
          } else {
            // Add new order
            return [orderMsg, ...prev].slice(0, 10); // Keep only the last 10
          }
        });
      }
    },
    // Auto-connect when component mounts
    true
  );

  // Get status badge color
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'processing':
        return 'bg-blue-100 text-blue-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  // Format date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-md shadow-md p-4 max-w-md mx-auto transition-colors">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">سفارش‌های اخیر</h2>
        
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
      
      {orders.length > 0 ? (
        <div className="space-y-3">
          {orders.map((order) => (
            <div key={order.order_id} className="p-3 border border-gray-100 rounded-md hover:bg-gray-50">
              <div className="flex justify-between items-center">
                <div className="flex-1">
                  <div className="flex justify-between">
                    <h3 className="font-medium">سفارش #{order.order_id.substring(0, 8)}</h3>
                    <span className={`text-xs px-2 py-1 rounded-full ${getStatusColor(order.status)}`}>
                      {order.status === 'completed' ? 'تکمیل شده' :
                       order.status === 'processing' ? 'در حال پردازش' :
                       order.status === 'pending' ? 'در انتظار' :
                       order.status === 'cancelled' ? 'لغو شده' : order.status}
                    </span>
                  </div>
                  
                  <div className="text-sm text-gray-500 mt-1">
                    بروزرسانی: {formatDate(order.updated_at)}
                  </div>
                </div>
              </div>
              
              {/* Additional order details can be added here */}
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-8 text-gray-500">
          <svg className="w-12 h-12 mx-auto mb-4 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          <p>هیچ سفارشی یافت نشد</p>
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