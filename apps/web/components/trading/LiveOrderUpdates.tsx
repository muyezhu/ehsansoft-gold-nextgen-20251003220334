'use client';

import React, { useEffect, useState } from 'react';
import { useOrderStream } from '@/hooks/useOrderStream';
import { OrdersService } from '@/lib/services/orders';
import { OrderUpdate } from '@/lib/services/orders';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Wifi, WifiOff, RefreshCw, Bell, BellOff } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { orderKeys } from '@/hooks/useOrders';

interface LiveOrderUpdatesProps {
  showHeader?: boolean;
  maxItems?: number;
  className?: string;
}

export function LiveOrderUpdates({
  showHeader = true,
  maxItems = 5,
  className = '',
}: LiveOrderUpdatesProps) {
  const [muted, setMuted] = useState(false);
  const queryClient = useQueryClient();
  
  // Use our order stream hook
  const {
    orderUpdates,
    lastUpdate,
    isConnected,
    error,
    reconnect
  } = useOrderStream('wss://api.melligold-nextgen.com/ws/orders', {
    showToasts: !muted,
    onOrderUpdate: (update) => {
      // Invalidate orders query cache when an update is received
      queryClient.invalidateQueries(orderKeys.lists());
      
      // If specific order is in cache, update it
      const cachedOrder = queryClient.getQueryData(orderKeys.detail(update.id));
      if (cachedOrder) {
        queryClient.invalidateQueries(orderKeys.detail(update.id));
      }
    }
  });
  
  // Format the last update time
  const formattedLastUpdate = lastUpdate ? new Date(lastUpdate).toLocaleTimeString('fa-IR') : '';
  
  // Function to get appropriate icon for status
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'FILLED':
        return <span className="text-green-500">●</span>;
      case 'PARTIALLY_FILLED':
        return <span className="text-blue-500">●</span>;
      case 'CANCELLED':
        return <span className="text-gray-500">●</span>;
      case 'REJECTED':
        return <span className="text-red-500">●</span>;
      default:
        return <span className="text-yellow-500">●</span>;
    }
  };
  
  // Toggle notifications
  const toggleNotifications = () => {
    setMuted(!muted);
  };
  
  return (
    <Card className={`shadow-sm ${className}`}>
      {showHeader && (
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-medium">آخرین تغییرات سفارش‌ها</CardTitle>
            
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
                    className="ml-2 p-0 h-8 text-primary"
                  >
                    اتصال مجدد
                  </Button>
                </div>
              )}
              
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleNotifications}
                className="p-1 h-8 w-8"
              >
                {muted ? <BellOff className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
              </Button>
            </div>
          </div>
        </CardHeader>
      )}
      
      <CardContent>
        {error ? (
          <Alert variant="destructive" className="mb-4">
            <AlertTitle>خطا در اتصال</AlertTitle>
            <AlertDescription>
              {error}
              <Button 
                onClick={reconnect}
                variant="outline" 
                size="sm"
                className="ml-2 mt-2"
              >
                <RefreshCw className="h-3 w-3 mr-1" />
                تلاش مجدد
              </Button>
            </AlertDescription>
          </Alert>
        ) : null}
        
        {orderUpdates.length === 0 ? (
          <div className="text-center py-6 text-gray-500">
            در انتظار تغییرات سفارش...
          </div>
        ) : (
          <div className="space-y-3">
            {orderUpdates.slice(-maxItems).reverse().map((update, index) => (
              <div 
                key={`${update.id}-${index}`}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-md border border-gray-100"
              >
                <div className="flex items-center">
                  {getStatusIcon(update.status)}
                  <div className="ml-2">
                    <div className="text-sm font-medium">
                      سفارش #{update.id.slice(0, 8)}
                    </div>
                    <div className="text-xs text-gray-500">
                      {new Date(update.updatedAt).toLocaleString('fa-IR')}
                    </div>
                  </div>
                </div>
                
                <Badge className={OrdersService.getStatusClass(update.status)}>
                  {OrdersService.formatStatus(update.status)}
                </Badge>
              </div>
            ))}
          </div>
        )}
        
        {orderUpdates.length > 0 && (
          <div className="mt-3 text-xs text-gray-500 text-left">
            آخرین به‌روزرسانی: {formattedLastUpdate}
          </div>
        )}
      </CardContent>
    </Card>
  );
} 