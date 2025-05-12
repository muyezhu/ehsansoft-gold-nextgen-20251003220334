"use client";

import React, { useState, useEffect, memo } from 'react';
import { TrendingUp, TrendingDown, AlertTriangle, Wifi, WifiOff } from 'lucide-react';
import { useGoldPrice } from '../../../../hooks/useGoldPrice';
import { formatMoney } from '../../../../lib/utils';

interface LivePriceUpdateProps {
  initialPrice?: number;
  className?: string;
}

function LivePriceUpdate({ 
  initialPrice = 3750000,
  className = ''
}: LivePriceUpdateProps) {
  // Use our gold price hook to get real-time updates
  const {
    currentPrice,
    priceChange,
    priceChangePercent,
    lastUpdate,
    connectionState,
    isConnected,
    reconnect
  } = useGoldPrice('wss://api.melligold-nextgen.com/ws/prices', {
    initialPrice,
    autoConnect: true
  });
  
  // Format the last update time
  const formattedLastUpdate = new Date(lastUpdate).toLocaleTimeString('fa-IR');
  
  // Determine price movement direction for styling
  const priceDirection = priceChange > 0 ? 'up' : priceChange < 0 ? 'down' : 'neutral';
  
  // Function to get appropriate color class based on direction
  const getDirectionClass = () => {
    switch (priceDirection) {
      case 'up': return 'text-green-600';
      case 'down': return 'text-red-600';
      default: return 'text-gray-700';
    }
  };
  
  // Function to get appropriate icon based on direction
  const DirectionIcon = () => {
    switch (priceDirection) {
      case 'up': return <TrendingUp className="h-5 w-5 text-green-600" />;
      case 'down': return <TrendingDown className="h-5 w-5 text-red-600" />;
      default: return null;
    }
  };
  
  return (
    <div className={`rounded-lg ${className}`}>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg font-medium text-gray-700">قیمت لحظه‌ای طلا</h3>
        
        <div className="flex items-center gap-2">
          {isConnected ? (
            <div className="flex items-center text-green-600 text-sm">
              <Wifi className="h-4 w-4 mr-1" />
              <span>آنلاین</span>
            </div>
          ) : (
            <div className="flex items-center text-red-600 text-sm">
              <WifiOff className="h-4 w-4 mr-1" />
              <span>آفلاین</span>
              <button 
                onClick={reconnect}
                className="ml-2 text-primary text-sm underline"
              >
                اتصال مجدد
              </button>
            </div>
          )}
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Current price */}
        <div className="bg-gray-50 p-4 rounded-lg border border-gray-100">
          <div className="text-sm text-gray-500 mb-1">قیمت فعلی (هر گرم)</div>
          <div className="text-2xl font-bold">{formatMoney(currentPrice)}</div>
        </div>
        
        {/* Price change */}
        <div className="bg-gray-50 p-4 rounded-lg border border-gray-100">
          <div className="text-sm text-gray-500 mb-1">تغییر قیمت</div>
          <div className={`text-2xl font-bold flex items-center ${getDirectionClass()}`}>
            <DirectionIcon />
            <span className="mr-1">{formatMoney(Math.abs(priceChange))}</span>
          </div>
        </div>
        
        {/* Percentage change */}
        <div className="bg-gray-50 p-4 rounded-lg border border-gray-100">
          <div className="text-sm text-gray-500 mb-1">درصد تغییر</div>
          <div className={`text-2xl font-bold flex items-center ${getDirectionClass()}`}>
            <DirectionIcon />
            <span className="mr-1">
              {Math.abs(priceChangePercent).toFixed(2)}٪
            </span>
          </div>
        </div>
      </div>
      
      <div className="mt-3 text-xs text-gray-500 flex justify-between">
        <span>آخرین به‌روزرسانی: {formattedLastUpdate}</span>
        {!isConnected && (
          <span className="text-amber-600 flex items-center">
            <AlertTriangle className="h-3 w-3 mr-1" />
            اطلاعات قیمت ممکن است به‌روز نباشد
          </span>
        )}
      </div>
    </div>
  );
}

// Use React.memo to prevent unnecessary re-renders
export default memo(LivePriceUpdate); 