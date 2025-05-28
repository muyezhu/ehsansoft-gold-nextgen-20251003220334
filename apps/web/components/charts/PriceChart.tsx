'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine
} from 'recharts';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { PriceService, PriceHistory, PricePoint, TimeInterval } from '@/lib/services/price';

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
        
        if (history && history.data) {
          setPriceHistory(history.data);
          
          // Update last price if available
          if (history.data.length > 0) {
            setLastPrice(history.data[history.data.length - 1].price);
          }
        } else {
          // If API fails, use sample data for demonstration
          const sampleData = PriceService.getSampleData(
            Math.floor(selectedTimeframe.duration / 3600),
            3600
          );
          setPriceHistory(sampleData);
          
          // Update last price if available
          if (sampleData.length > 0) {
            setLastPrice(sampleData[sampleData.length - 1].price);
          }
        }
      } catch (err) {
        console.error('Error fetching price history:', err);
        setError('Failed to load price history data');
        
        // Use sample data as fallback
        const sampleData = PriceService.getSampleData(
          Math.floor(selectedTimeframe.duration / 3600),
          3600
        );
        setPriceHistory(sampleData);
      } finally {
        setLoading(false);
      }
    };
    
    fetchPriceHistory();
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
  
  return (
    <div className={`${className} w-full`}>
      {showControls && (
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center space-x-2">
            <span className="text-2xl font-bold">
              {lastPrice ? PriceService.formatPrice(lastPrice, currency) : '-'}
            </span>
            <span 
              className={`text-sm font-medium ${
                priceChange >= 0 ? 'text-green-600' : 'text-red-600'
              }`}
            >
              {priceChange >= 0 ? '+' : ''}
              {priceChange.toFixed(2)} ({priceChangePercent.toFixed(2)}%)
            </span>
          </div>
          
          <div className="flex space-x-1">
            {TIMEFRAMES.map((timeframe) => (
              <Button
                key={timeframe.value}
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
      
      <div style={{ width: '100%', height }}>
        <ResponsiveContainer>
          <AreaChart
            data={priceHistory}
            margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
          >
            <defs>
              <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={chartColor} stopOpacity={0.8} />
                <stop offset="95%" stopColor={chartColor} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
            <XAxis 
              dataKey="timestamp" 
              tickFormatter={formatXAxis} 
              tick={{ fontSize: 12 }}
              stroke="#9ca3af"
            />
            <YAxis 
              domain={['auto', 'auto']}
              tickFormatter={(value) => value.toFixed(0)}
              width={50}
              tick={{ fontSize: 12 }}
              stroke="#9ca3af"
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="price"
              stroke={chartColor}
              fillOpacity={1}
              fill="url(#colorPrice)"
              activeDot={{ r: 6 }}
            />
            {lastPrice && (
              <ReferenceLine
                y={lastPrice}
                stroke={chartColor}
                strokeDasharray="3 3"
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>
      
      {error && (
        <div className="mt-2 text-sm text-red-600">
          {error}
        </div>
      )}
    </div>
  );
} 