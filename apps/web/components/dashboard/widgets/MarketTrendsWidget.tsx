'use client';

import { useState, useEffect, memo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from '@/lib/dynamic-recharts';
import { ArrowUp, ArrowDown, Clock } from 'lucide-react';

interface MarketTrendsWidgetProps {
  className?: string;
}

interface PriceDataPoint {
  time: string;
  price: number;
}

export const MarketTrendsWidget = memo(function MarketTrendsWidget({ className = '' }: MarketTrendsWidgetProps) {
  const [period, setPeriod] = useState<'day' | 'week' | 'month'>('day');
  const [priceData, setPriceData] = useState<PriceDataPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [priceChange, setPriceChange] = useState<{
    value: number;
    percentage: number;
    direction: 'up' | 'down' | 'none';
  }>({ value: 0, percentage: 0, direction: 'none' });

  useEffect(() => {
    async function fetchPriceData() {
      setLoading(true);
      setError(null);
      
      try {
        // Call our gold price API
        const response = await fetch(`/api/market/gold-price?period=${period}`);
        
        if (!response.ok) {
          throw new Error(`Error fetching price data: ${response.status}`);
        }
        
        const result = await response.json();
        
        if (!result.data || !Array.isArray(result.data)) {
          throw new Error('Invalid data format received from API');
        }
        
        // Transform API data to our component's format
        const formattedData = result.data.map((point: any) => {
          const date = new Date(point.timestamp);
          let timeFormat;
          
          if (period === 'day') {
            timeFormat = new Intl.DateTimeFormat('fa-IR', { hour: '2-digit', minute: '2-digit' });
          } else if (period === 'week') {
            timeFormat = new Intl.DateTimeFormat('fa-IR', { weekday: 'short' });
          } else {
            timeFormat = new Intl.DateTimeFormat('fa-IR', { month: 'short', day: 'numeric' });
          }
          
          return {
            time: timeFormat.format(date),
            price: point.price
          };
        });
        
        setPriceData(formattedData);
        
        // Calculate price change
        if (formattedData.length >= 2) {
          const firstPrice = formattedData[0].price;
          const lastPrice = formattedData[formattedData.length - 1].price;
          const change = lastPrice - firstPrice;
          const percentage = (change / firstPrice) * 100;
          
          setPriceChange({
            value: Math.abs(change),
            percentage: Math.abs(percentage),
            direction: change >= 0 ? 'up' : 'down'
          });
        }
      } catch (error) {
        console.error('Error fetching price data:', error);
        setError('Failed to load price data. Please try again later.');
      } finally {
        setLoading(false);
      }
    }
    
    fetchPriceData();
  }, [period]);

  return (
    <Card className={`h-full ${className}`}>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg font-semibold">روند قیمت طلا</CardTitle>
        <Tabs value={period} onValueChange={(value) => setPeriod(value as 'day' | 'week' | 'month')} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="day">امروز</TabsTrigger>
            <TabsTrigger value="week">هفته</TabsTrigger>
            <TabsTrigger value="month">ماه</TabsTrigger>
          </TabsList>
        </Tabs>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center items-center h-[200px]">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
          </div>
        ) : error ? (
          <div className="flex justify-center items-center h-[200px] text-destructive text-sm">
            {error}
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-4">
              <div className="text-2xl font-bold">
                {priceData.length > 0 ? (priceData[priceData.length - 1].price / 10).toLocaleString() : '۰'} تومان
              </div>
              <div className={`flex items-center ${
                priceChange.direction === 'up' ? 'text-success' : 
                priceChange.direction === 'down' ? 'text-destructive' : ''
              }`}>
                {priceChange.direction === 'up' ? (
                  <ArrowUp className="h-4 w-4 mr-1" />
                ) : priceChange.direction === 'down' ? (
                  <ArrowDown className="h-4 w-4 mr-1" />
                ) : (
                  <Clock className="h-4 w-4 mr-1" />
                )}
                <span className="text-sm font-medium">
                  {priceChange.value > 0 ? (priceChange.value / 10).toLocaleString() + ' تومان' : 'بدون تغییر'}
                </span>
                <span className="text-xs ml-1">
                  ({priceChange.percentage.toFixed(2)}%)
                </span>
              </div>
            </div>
            
            <div className="h-[200px] mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={priceData} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis 
                    dataKey="time"
                    tick={{ fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis 
                    domain={['dataMin - 100000', 'dataMax + 100000']}
                    tick={{ fontSize: 12 }}
                    tickFormatter={(value) => `${(value / 10000000).toFixed(1)}`}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip 
                    formatter={(value) => [(value as number / 10).toLocaleString() + ' تومان', 'قیمت']}
                    labelFormatter={(label) => `زمان: ${label}`}
                  />
                  <Line
                    type="monotone"
                    dataKey="price"
                    stroke="#047857"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 6, strokeWidth: 0 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
});
