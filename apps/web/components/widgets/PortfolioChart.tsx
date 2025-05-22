'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { WidgetConfig } from '@/lib/dashboard/dashboard-context';
import { useWebSocket } from '@/hooks/useWebSocket';
import { DynamicPriceChart } from '@/lib/dynamic-components';

interface PortfolioChartWidgetProps {
  widget: WidgetConfig;
}

// Mock portfolio history data generation
const generatePortfolioHistory = (days: number) => {
  const data = [];
  const today = new Date();
  
  // Base values
  let baseValue = 120000000; // 120 million Toman
  let goldValue = baseValue * 0.7; // 70% gold
  let fiatValue = baseValue * 0.3; // 30% cash
  let cryptoValue = days > 60 ? baseValue * 0.1 : 0; // Only include crypto for longer timeframes
  
  for (let i = days; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    
    // Add some random fluctuation
    const fluctuation = Math.sin(i / 10) * 0.05 + (Math.random() * 0.04 - 0.02);
    const dayFactor = 1 + fluctuation;
    
    // Update base values with daily fluctuation
    baseValue *= dayFactor;
    goldValue *= 1 + (fluctuation * 1.2); // Gold is more volatile
    fiatValue *= 1 + (fluctuation * 0.3); // Cash is more stable
    
    if (cryptoValue > 0) {
      cryptoValue *= 1 + (fluctuation * 2.5); // Crypto is much more volatile
    }
    
    const entry: any = {
      date: date.toLocaleDateString('fa-IR', { 
        month: 'short', 
        day: 'numeric'
      }),
      value: Math.round(baseValue),
      gold: Math.round(goldValue),
      fiat: Math.round(fiatValue)
    };
    
    if (cryptoValue > 0) {
      entry.crypto = Math.round(cryptoValue);
    }
    
    data.push(entry);
  }
  
  return data;
};

export function PortfolioChartWidget({ widget }: PortfolioChartWidgetProps) {
  const [timeframe, setTimeframe] = useState<string>(widget.settings?.period || '1w');
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [currentValue, setCurrentValue] = useState<number>(0);
  const [previousValue, setPreviousValue] = useState<number>(0);
  
  // Optional WebSocket connection for real-time updates
  const { lastMessage } = useWebSocket('/api/ws/portfolio');
  
  useEffect(() => {
    async function fetchPortfolioHistory() {
      setLoading(true);
      
      try {
        // In a real app, we would fetch this from an API
        // const response = await fetch(`/api/user/portfolio/history?period=${timeframe}`);
        // const data = await response.json();
        
        // For now, just use mock data
        let days = 7;
        
        switch(timeframe) {
          case '1d':
            days = 1;
            break;
          case '1w':
            days = 7;
            break;
          case '1m':
            days = 30;
            break;
          case '3m':
            days = 90;
            break;
          case '1y':
            days = 365;
            break;
          default:
            days = 7;
        }
        
        const mockData = generatePortfolioHistory(days);
        setData(mockData);
        
        // Set current and previous values
        if (mockData.length > 0) {
          setCurrentValue(mockData[mockData.length - 1].value);
          setPreviousValue(mockData[0].value);
        }
      } catch (error) {
        console.error('Failed to fetch portfolio history:', error);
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
} 