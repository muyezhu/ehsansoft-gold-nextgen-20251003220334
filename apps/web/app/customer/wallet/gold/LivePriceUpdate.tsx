"use client";

import React from 'react';
import { TrendingUp, TrendingDown, AlertTriangle, Wifi, WifiOff, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { usePriceStream } from '@/hooks/usePriceStream';
import { PriceService } from '@/lib/services/price';
import { PriceChart } from '@/components/charts/PriceChart';

interface LivePriceUpdateProps {
  initialPrice?: number;
  className?: string;
}

export default function LivePriceUpdate({ 
  initialPrice = 3750000,
  className = ''
}: LivePriceUpdateProps) {
  // Use our real-time price stream hook
  const {
    currentPrice,
    lastUpdate,
    isLoading,
    error,
    isConnected,
    reconnect,
    refresh
  } = usePriceStream('wss://api.melligold-nextgen.com/ws/prices', {
    autoConnect: true,
    fallbackPollingInterval: 15000 // 15 seconds fallback polling
  });
  
  // Format the last update time
  const formattedLastUpdate = new Date(lastUpdate).toLocaleTimeString('fa-IR');
  
  // Calculate price change values
  const priceChange = currentPrice ? currentPrice.daily_change : 0;
  const priceChangePercent = currentPrice ? priceChange / (currentPrice.buy_price - priceChange) * 100 : 0;
  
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
    <Card className={`rounded-lg shadow-sm ${className}`}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-medium text-gray-700">قیمت لحظه‌ای طلا</CardTitle>
          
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
                <Button 
                  onClick={reconnect}
                  variant="ghost"
                  size="sm"
                  className="ml-2 text-primary text-sm p-0 h-auto"
                >
                  اتصال مجدد
                </Button>
              </div>
            )}
            
            <Button
              variant="ghost"
              size="sm"
              onClick={refresh}
              disabled={isLoading}
              className="p-1 h-8 w-8"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        {currentPrice ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              {/* Current price */}
              <div className="bg-gray-50 p-4 rounded-lg border border-gray-100">
                <div className="text-sm text-gray-500 mb-1">قیمت فعلی (هر گرم)</div>
                <div className="text-2xl font-bold">
                  {PriceService.formatLocalPrice(currentPrice.buy_price)}
                </div>
              </div>
              
              {/* Price change */}
              <div className="bg-gray-50 p-4 rounded-lg border border-gray-100">
                <div className="text-sm text-gray-500 mb-1">تغییر قیمت</div>
                <div className={`text-2xl font-bold flex items-center ${getDirectionClass()}`}>
                  <DirectionIcon />
                  <span className="mr-1">
                    {PriceService.formatLocalPrice(Math.abs(priceChange))}
                  </span>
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
            
            {/* Price chart */}
            <div className="mt-6">
              <PriceChart 
                height={250}
                showControls={true}
                initialPrice={currentPrice.buy_price}
              />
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
          </>
        ) : (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-gray-500">در حال دریافت اطلاعات قیمت...</p>
            {error && (
              <p className="text-red-500 mt-2 text-sm">{error}</p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
} 