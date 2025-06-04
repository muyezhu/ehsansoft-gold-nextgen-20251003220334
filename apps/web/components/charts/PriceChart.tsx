'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine
} from '@/lib/dynamic-recharts';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { PriceService, PriceHistory, PricePoint, TimeInterval, PriceData } from '@/lib/services/price';
import { AlertCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

interface TimeframeOption {
  label: string;
  value: TimeInterval;
  duration: number; // in seconds
}

const TIMEFRAMES: TimeframeOption[] = [
  { label: '1H', value: '1m', duration: 60 * 60 },
  { label: '1D', value: '5m', duration: 24 * 60 * 60 },
  { label: '1W', value: '1h', duration: 7 * 24 * 60 * 60 },
  { label: '1M', value: '4h', duration: 30 * 24 * 60 * 60 },
  { label: '3M', value: '1d', duration: 90 * 24 * 60 * 60 },
  { label: '1Y', value: '1w', duration: 365 * 24 * 60 * 60 },
];

interface PriceChartProps {
  symbol?: string;
  currency?: string;
  height?: number;
  initialPrice?: number;
  showControls?: boolean;
  className?: string;
}

export function PriceChart({
  symbol = 'XAU',
  currency = 'USD',
  height = 300,
  initialPrice,
  showControls = true,
  className = '',
}: PriceChartProps) {
  // State
  const [selectedTimeframe, setSelectedTimeframe] = useState<TimeframeOption>(TIMEFRAMES[1]); // Default to 1D
  const [priceHistory, setPriceHistory] = useState<PricePoint[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [lastPrice, setLastPrice] = useState<number | undefined>(initialPrice);
  const [realtimeEnabled, setRealtimeEnabled] = useState<boolean>(true);
  
  // Refs
  const wsCleanupRef = useRef<(() => void) | null>(null);
  
  // Calculate time range based on selected timeframe
  const timeRange = useMemo(() => {
    const endTime = Math.floor(Date.now() / 1000);
    const startTime = endTime - selectedTimeframe.duration;
    return { startTime, endTime };
  }, [selectedTimeframe]);
  
  // Calculate price change
  const priceChange = useMemo(() => {
    if (priceHistory.length < 2 || !lastPrice) return 0;
    const firstPrice = priceHistory[0].price;
    return lastPrice - firstPrice;
  }, [priceHistory, lastPrice]);
  
  // Calculate price change percentage
  const priceChangePercent = useMemo(() => {
    if (priceHistory.length < 2 || !lastPrice) return 0;
    const firstPrice = priceHistory[0].price;
    return ((lastPrice - firstPrice) / firstPrice) * 100;
  }, [priceHistory, lastPrice]);
  
  // Get chart color based on price change
  const chartColor = useMemo(() => {
    return priceChange >= 0 ? 'rgba(16, 185, 129, 1)' : 'rgba(239, 68, 68, 1)';
  }, [priceChange]);
  
  // Set up WebSocket connection for real-time price updates
  useEffect(() => {
    if (!realtimeEnabled) return;
    
    // Don't use real-time updates for timeframes larger than 1 day
    if (selectedTimeframe.duration > 24 * 60 * 60) return;
    
    // Cleanup previous connection if exists
    if (wsCleanupRef.current) {
      wsCleanupRef.current();
      wsCleanupRef.current = null;
    }
    
    // Subscribe to real-time price updates
    const cleanup = PriceService.subscribeToRealTimePrices(
      (priceData: PriceData) => {
        // Update last price
        setLastPrice(priceData.buy_price);
        
        // Add new price point to history if we have history data
        if (priceHistory.length > 0) {
          const newPoint: PricePoint = {
            timestamp: Math.floor(Date.now() / 1000),
            price: priceData.buy_price,
            volume: 0, // Volume not available in real-time updates
          };
          
          setPriceHistory(prevHistory => {
            // Remove old points to maintain the same number of points
            const updatedHistory = [...prevHistory];
            
            // Check if the last timestamp is close to the current one
            const lastPoint = updatedHistory[updatedHistory.length - 1];
            const timeThreshold = getTimeThresholdForInterval(selectedTimeframe.value);
            
            if (newPoint.timestamp - lastPoint.timestamp < timeThreshold) {
              // Update the last point instead of adding a new one
              updatedHistory[updatedHistory.length - 1] = newPoint;
            } else {
              // Add new point and remove the oldest one
              updatedHistory.push(newPoint);
              updatedHistory.shift();
            }
            
            return updatedHistory;
          });
        }
      },
      (error: Error) => {
        console.error('WebSocket error:', error);
        // Don't set error state here, as it would replace the chart with an error message
        // Just log the error and continue showing the static chart
      }
    );
    
    wsCleanupRef.current = cleanup;
    
    // Cleanup on unmount or when timeframe changes
    return () => {
      if (cleanup) {
        cleanup();
      }
    };
  }, [realtimeEnabled, selectedTimeframe, priceHistory]);
  
  // Helper function to get time threshold based on interval
  const getTimeThresholdForInterval = (interval: TimeInterval): number => {
    switch (interval) {
      case '1m': return 60;
      case '5m': return 5 * 60;
      case '15m': return 15 * 60;
      case '1h': return 60 * 60;
      case '4h': return 4 * 60 * 60;
      case '1d': return 24 * 60 * 60;
      case '1w': return 7 * 24 * 60 * 60;
      default: return 60;
    }
  };
  
  // Load price history data
  useEffect(() => {
    const fetchPriceHistory = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const { startTime, endTime } = timeRange;
        
        // Fetch historical price data
        const history = await PriceService.getPriceHistory(
          selectedTimeframe.value,
          startTime,
          endTime
        );
        
        if (history && history.data && history.data.length > 0) {
          setPriceHistory(history.data);
          
          // Update last price if available
          const lastDataPoint = history.data[history.data.length - 1];
          setLastPrice(lastDataPoint.price);
        } else {
          setError('No price data available for the selected timeframe');
        }
      } catch (err) {
        console.error('Error fetching price history:', err);
        setError('Failed to load price history data. Please try again later.');
      } finally {
        setLoading(false);
      }
    };
    
    fetchPriceHistory();
    
    // Disable real-time updates when changing timeframe
    if (wsCleanupRef.current) {
      wsCleanupRef.current();
      wsCleanupRef.current = null;
    }
    
    // Re-enable real-time updates after loading history
    setRealtimeEnabled(true);
  }, [timeRange, selectedTimeframe]);
  
  // Format X-axis timestamp
  const formatXAxis = (timestamp: number) => {
    const date = new Date(timestamp * 1000);
    
    // Format based on timeframe
    if (selectedTimeframe.value === '1m' || selectedTimeframe.value === '5m') {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (selectedTimeframe.value === '1h' || selectedTimeframe.value === '4h') {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit' });
    } else {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
  };
  
  // Format tooltip value
  const formatTooltipValue = (value: number) => {
    return PriceService.formatPrice(value, currency);
  };
  
  // Custom tooltip component
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const price = payload[0].value;
      const date = new Date(label * 1000);
      return (
        <div className="bg-white p-2 border border-gray-200 shadow-sm rounded-md">
          <p className="text-sm font-medium">{PriceService.formatPrice(price, currency)}</p>
          <p className="text-xs text-gray-500">
            {date.toLocaleDateString([], { 
              year: 'numeric', 
              month: 'short', 
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })}
          </p>
        </div>
      );
    }
    return null;
  };
  
  // Render loading skeleton
  if (loading) {
    return (
      <div className={`${className} w-full`}>
        {showControls && (
          <div className="flex justify-between items-center mb-4">
            <Skeleton className="h-5 w-24" />
            <div className="flex space-x-1">
              {TIMEFRAMES.map((_, index) => (
                <Skeleton key={index} className="h-8 w-10" />
              ))}
            </div>
          </div>
        )}
        <Skeleton className={`w-full h-[${height}px]`} />
      </div>
    );
  }
  
  // Render error state
  if (error) {
    return (
      <div className={`${className} w-full`}>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>
            {error}
          </AlertDescription>
        </Alert>
      </div>
    );
  }
  
  return (
    <div className={`${className} w-full`}>
      {/* Controls */}
      {showControls && (
        <div className="flex justify-between items-center mb-4">
          <div className="flex flex-col">
            <div className="text-2xl font-bold">
              {lastPrice ? PriceService.formatPrice(lastPrice, currency) : 'N/A'}
            </div>
            <div className={`text-sm ${priceChange >= 0 ? 'text-green-500' : 'text-red-500'}`}>
              {priceChange >= 0 ? '+' : ''}{priceChange.toFixed(2)} ({priceChangePercent.toFixed(2)}%)
            </div>
          </div>
          <div className="flex space-x-1">
            {TIMEFRAMES.map((timeframe) => (
              <Button
                key={timeframe.label}
                variant={selectedTimeframe.value === timeframe.value ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedTimeframe(timeframe)}
              >
                {timeframe.label}
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* Chart */}
      <div className={`w-full h-[${height}px]`}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={priceHistory}
            margin={{
              top: 10,
              right: 0,
              left: 0,
              bottom: 0,
            }}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="timestamp"
              tickFormatter={formatXAxis}
              tick={{ fontSize: 12 }}
              minTickGap={40}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              domain={['auto', 'auto']}
              tick={{ fontSize: 12 }}
              tickFormatter={(value) => value.toFixed(0)}
              width={60}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <defs>
              <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={chartColor} stopOpacity={0.8} />
                <stop offset="95%" stopColor={chartColor} stopOpacity={0} />
              </linearGradient>
            </defs>
            <Area
              type="monotone"
              dataKey="price"
              stroke={chartColor}
              fillOpacity={1}
              fill="url(#priceGradient)"
              isAnimationActive={false}
            />
            {priceHistory.length > 0 && (
              <ReferenceLine
                y={priceHistory[0].price}
                stroke="gray"
                strokeDasharray="3 3"
                opacity={0.5}
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>
      
      {/* Real-time updates toggle */}
      <div className="mt-2 flex justify-end">
        <Button 
          variant="ghost" 
          size="sm"
          onClick={() => setRealtimeEnabled(!realtimeEnabled)}
          className={`text-xs ${realtimeEnabled ? 'text-green-600' : 'text-gray-400'}`}
        >
          {realtimeEnabled ? '🟢 Live Updates' : '⚪ Live Updates Paused'}
        </Button>
      </div>
    </div>
  );
} 