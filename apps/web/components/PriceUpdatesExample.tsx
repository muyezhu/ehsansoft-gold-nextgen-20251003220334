'use client';

import React, { useState, useEffect } from 'react';
import { usePriceUpdates } from '../lib/contexts/websocket';
import type { PriceMessage } from '../lib/services/websocket';

/**
 * Example component showing how to use WebSocket for real-time price updates
 */
export function PriceUpdatesExample() {
  const [goldPrice, setGoldPrice] = useState(3750000);
  const [silverPrice, setSilverPrice] = useState(42000);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);

  // Use the price updates WebSocket hook
  const {
    isConnected,
    isConnecting,
    connect,
    disconnect,
    connectionState,
    latestMessage
  } = usePriceUpdates(
    // Message handler callback
    (message) => {
      if (message.type === 'price') {
        const priceMsg = message as PriceMessage;
        
        // Update state based on the asset
        if (priceMsg.asset === 'XAU') {
          setGoldPrice(priceMsg.price);
        } else if (priceMsg.asset === 'XAG') {
          setSilverPrice(priceMsg.price);
        }
        
        // Update last updated timestamp
        setLastUpdated(new Date());
      }
    },
    // Auto-connect when component mounts
    true
  );

  // Format price with commas
  const formatPrice = (price: number) => {
    return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-md shadow-md p-4 max-w-md mx-auto transition-colors">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">قیمت لحظه‌ای</h2>
        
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
      
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <span className="font-medium">طلا (هر گرم)</span>
          <span className="text-lg">{formatPrice(goldPrice)} تومان</span>
        </div>
        
        <div className="flex justify-between items-center">
          <span className="font-medium">نقره (هر گرم)</span>
          <span className="text-lg">{formatPrice(silverPrice)} تومان</span>
        </div>
      </div>
      
      {lastUpdated && (
        <div className="mt-4 text-right text-xs text-gray-500">
          آخرین بروزرسانی: {lastUpdated.toLocaleTimeString()}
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