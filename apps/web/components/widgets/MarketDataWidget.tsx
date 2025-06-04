'use client';

import React, { useEffect, useState, memo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useApiQuery } from '@/hooks/useApi';
import { DynamicLineChart } from '@/lib/dynamic-components';
import { Badge } from '@/components/ui/badge';
import { ArrowDown, ArrowUp, RefreshCw } from 'lucide-react';

// Market data type definition
interface MarketData {
  price: number;
  open: number;
  high: number;
  low: number;
  change: number;
  changePercent: number;
  volume: number;
  timestamp: string;
  history: {
    date: string;
    value: number;
  }[];
}

interface MarketDataWidgetProps {
  symbol?: string;
  title?: string;
  description?: string;
  refreshInterval?: number;
  className?: string;
}

/**
 * Market Data Widget that uses React Query for auto-refreshing data
 * This demonstrates the use of React Query for data fetching and caching
 */
export const MarketDataWidget = memo(function MarketDataWidget({
  symbol = 'XAU/USD',
  title = 'Gold Price',
  description = 'Live market data with auto-refresh',
  refreshInterval = 30000, // 30 seconds
  className = '',
}: MarketDataWidgetProps) {
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);
  
  // Use React Query to fetch market data with auto-refresh
  const { data, isLoading, error, isRefetching, refetch } = useApiQuery<MarketData>(
    ['market-data', symbol], 
    `/api/market/price?symbol=${encodeURIComponent(symbol)}`,
    {
      queryOptions: {
        refetchInterval: refreshInterval,
      }
    }
  );

  // Update the last refreshed time whenever data changes
  useEffect(() => {
    if (data) {
      setLastRefreshed(new Date());
    }
  }, [data]);
  
  // Format the time since last refresh
  const getRefreshTime = () => {
    if (!lastRefreshed) return '';
    
    const seconds = Math.floor((new Date().getTime() - lastRefreshed.getTime()) / 1000);
    
    if (seconds < 60) {
      return `${seconds}s ago`;
    } else if (seconds < 3600) {
      return `${Math.floor(seconds / 60)}m ago`;
    } else {
      return `${Math.floor(seconds / 3600)}h ago`;
    }
  };

  return (
    <Card className={className}>
      <CardHeader className="space-y-0 pb-2">
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-lg mb-1">{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
          
          <div className="flex items-center space-x-2">
            {lastRefreshed && (
              <span className="text-xs text-muted-foreground">{getRefreshTime()}</span>
            )}
            <button 
              onClick={() => refetch()} 
              className="p-1 rounded-full hover:bg-muted"
            >
              <RefreshCw className={`h-4 w-4 ${isRefetching ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        {isLoading ? (
          <>
            <Skeleton className="h-6 w-24 mb-2" />
            <Skeleton className="h-10 w-32 mb-4" />
            <Skeleton className="h-[200px] w-full mb-4" />
            <div className="flex justify-between">
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-20" />
            </div>
          </>
        ) : error ? (
          <div className="text-destructive py-8 text-center">
            <p className="mb-2">Failed to load market data</p>
            <button 
              onClick={() => refetch()}
              className="text-sm underline"
            >
              Retry
            </button>
          </div>
        ) : data ? (
          <>
            <div className="mb-4">
              <div className="flex items-baseline justify-between">
                <h3 className="text-2xl font-bold">
                  ${data.price.toFixed(2)}
                </h3>
                
                <Badge variant={data.change >= 0 ? "success" : "destructive"} className="ml-2">
                  {data.change >= 0 ? <ArrowUp className="mr-1 h-3 w-3" /> : <ArrowDown className="mr-1 h-3 w-3" />}
                  {data.change.toFixed(2)} ({data.changePercent.toFixed(2)}%)
                </Badge>
              </div>
              
              <div className="text-sm text-muted-foreground mt-1">
                {new Date(data.timestamp).toLocaleString()}
              </div>
            </div>
            
            <div className="h-[200px] mb-4">
              <DynamicLineChart
                data={data.history}
                height={200}
                width="100%"
                lineColor={data.change >= 0 ? "#10b981" : "#ef4444"}
                fillColor={data.change >= 0 ? "rgba(16, 185, 129, 0.1)" : "rgba(239, 68, 68, 0.1)"}
                showGrid={true}
              />
            </div>
            
            <div className="grid grid-cols-4 gap-2 text-sm">
              <div>
                <div className="text-muted-foreground">Open</div>
                <div className="font-medium">${data.open.toFixed(2)}</div>
              </div>
              <div>
                <div className="text-muted-foreground">High</div>
                <div className="font-medium">${data.high.toFixed(2)}</div>
              </div>
              <div>
                <div className="text-muted-foreground">Low</div>
                <div className="font-medium">${data.low.toFixed(2)}</div>
              </div>
              <div>
                <div className="text-muted-foreground">Volume</div>
                <div className="font-medium">{(data.volume / 1000).toFixed(1)}K</div>
              </div>
            </div>
          </>
        ) : null}
      </CardContent>
    </Card>
  );
});
