'use client';

import React, { useState, useEffect, useMemo, memo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { WidgetConfig } from '@/lib/dashboard/dashboard-context';
import { useWebSocket } from '@/hooks/useWebSocket';
import { DynamicPriceChart } from '@/lib/dynamic-components';

interface PortfolioChartWidgetProps {
  widget: WidgetConfig;
}

// Define the portfolio data types
interface PortfolioDataPoint {
  date: string;
  value: number;
  gold: number;
  fiat: number;
  crypto?: number;
}

export const PortfolioChartWidget = memo(function PortfolioChartWidget({ widget }: PortfolioChartWidgetProps) {
  const [timeframe, setTimeframe] = useState<string>(widget.settings?.period || '1w');
  const [data, setData] = useState<PortfolioDataPoint[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [currentValue, setCurrentValue] = useState<number>(0);
  const [previousValue, setPreviousValue] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  
  // Optional WebSocket connection for real-time updates
  const { lastMessage } = useWebSocket('/api/ws/portfolio');
  
  useEffect(() => {
    async function fetchPortfolioHistory() {
      setLoading(true);
      setError(null);
      
      try {
        // Fetch real data from API
        const response = await fetch(`/api/user/portfolio/history?period=${timeframe}`);
        
        if (!response.ok) {
          throw new Error(`Error ${response.status}: ${response.statusText}`);
        }
        
        const result = await response.json();
        
        if (!result.data || !Array.isArray(result.data)) {
          throw new Error('Invalid data format received from API');
        }
        
        setData(result.data);
        
        // Set current and previous values
        if (result.data.length > 0) {
          setCurrentValue(result.data[result.data.length - 1].value);
          setPreviousValue(result.data[0].value);
        }
      } catch (error) {
        console.error('Failed to fetch portfolio history:', error);
        setError('Failed to load portfolio data. Please try again later.');
      } finally {
        setLoading(false);
      }
    }
    
    fetchPortfolioHistory();
  }, [timeframe]);
  
  // Handle WebSocket updates
  useEffect(() => {
    if (lastMessage) {
      try {
        const update = JSON.parse(lastMessage.data);
        
        if (update.type === 'portfolio_update') {
          // Update the latest value in the chart
          if (data.length > 0) {
            const updatedData = [...data];
            const lastIndex = updatedData.length - 1;
            
            updatedData[lastIndex] = {
              ...updatedData[lastIndex],
              value: update.value,
              gold: update.assets.gold,
              fiat: update.assets.fiat,
              crypto: update.assets.crypto
            };
            
            setData(updatedData);
            setCurrentValue(update.value);
          }
        }
      } catch (error) {
        console.error('Error processing WebSocket message:', error);
      }
    }
  }, [lastMessage, data]);
  
  // Generate chart data series
  const chartData = useMemo(() => {
    return data.map(point => ({
      date: point.date,
      value: point.value,
      price: point.value, // For compatibility with dynamic chart
      open: point.value * 0.99,
      close: point.value,
      high: point.value * 1.02,
      low: point.value * 0.98,
      volume: point.value * 0.1
    }));
  }, [data]);
  
  // Calculate price change
  const change = useMemo(() => {
    return currentValue - previousValue;
  }, [currentValue, previousValue]);
  
  const changePercentage = useMemo(() => {
    if (previousValue === 0) return 0;
    return (change / previousValue) * 100;
  }, [change, previousValue]);

  // Format large numbers in Toman currency
  const formatCurrency = (value: number): string => {
    // First convert to millions
    const millions = value / 1000000;
    
    if (millions >= 1) {
      return `${millions.toFixed(2)} میلیون تومان`;
    } else {
      return `${(value).toLocaleString()} تومان`;
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center">
        <h3 className="text-sm font-medium">{widget.settings?.title || "ارزش سبد دارایی"}</h3>
        <Tabs defaultValue={timeframe} onValueChange={setTimeframe} className="h-8">
          <TabsList className="h-8">
            <TabsTrigger value="1d" className="text-xs h-6 px-2">1D</TabsTrigger>
            <TabsTrigger value="1w" className="text-xs h-6 px-2">1W</TabsTrigger>
            <TabsTrigger value="1m" className="text-xs h-6 px-2">1M</TabsTrigger>
            <TabsTrigger value="3m" className="text-xs h-6 px-2">3M</TabsTrigger>
            <TabsTrigger value="1y" className="text-xs h-6 px-2">1Y</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      
      {loading ? (
        <div className="h-[200px] w-full flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
        </div>
      ) : error ? (
        <div className="h-[200px] w-full flex items-center justify-center text-destructive text-sm">
          {error}
        </div>
      ) : (
        <div className="h-[200px] w-full">
          <DynamicPriceChart
            data={chartData}
            title=""
            height={200}
            width="100%"
            showVolume={false}
            showLegend={false}
            currencySymbol="تومان"
            colorScheme={{
              up: '#10b981',
              down: '#ef4444',
              primary: '#10b981',
              grid: '#374151',
              tooltip: '#fff'
            }}
          />
        </div>
      )}
      
      <div className="flex justify-between items-center pt-2 border-t border-border">
        <div>
          <div className="text-xs text-muted-foreground">ارزش فعلی</div>
          <div className="text-md font-bold">{formatCurrency(currentValue)}</div>
        </div>
        <div>
          <div className="text-xs text-muted-foreground">تغییر ({timeframe})</div>
          <div className={`text-md font-bold ${change >= 0 ? 'text-green-500' : 'text-red-500'}`}>
            {change >= 0 ? '+' : ''}{formatCurrency(change)}
            <span className="text-xs mx-1">
              ({change >= 0 ? '+' : ''}{changePercentage.toFixed(2)}%)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
});
