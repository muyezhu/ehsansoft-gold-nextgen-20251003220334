'use client';

import React, { useState, useEffect } from 'react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Legend
} from 'recharts';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { WidgetConfig } from '@/lib/dashboard/dashboard-context';

interface PriceChartWidgetProps {
  widget: WidgetConfig;
}

// Generate mock data
const generateData = (days: number) => {
  const data = [];
  const today = new Date();
  
  for (let i = days; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    
    // Base price with some randomness
    const basePrice = 2000 + Math.sin(i / 5) * 50;
    const randomFactor = Math.random() * 30 - 15;
    
    data.push({
      date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      price: basePrice + randomFactor,
    });
  }
  
  return data;
};

export function PriceChartWidget({ widget }: PriceChartWidgetProps) {
  const [timeframe, setTimeframe] = useState<string>(widget.settings?.period || '1w');
  const [data, setData] = useState<any[]>([]);
  
  useEffect(() => {
    // Generate data based on selected timeframe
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
    
    setData(generateData(days));
  }, [timeframe, widget.settings?.period]);

  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center">
        <h3 className="text-sm font-medium">{widget.settings?.symbol || 'Gold (XAU/USD)'}</h3>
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
      
      <div className="h-[160px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{ top: 5, right: 5, left: 5, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#444" opacity={0.1} />
            <XAxis 
              dataKey="date" 
              tick={{ fontSize: 10 }}
              tickLine={{ stroke: '#888' }}
              axisLine={{ stroke: '#888' }}
            />
            <YAxis 
              tick={{ fontSize: 10 }}
              tickFormatter={(value) => `$${value}`}
              tickLine={{ stroke: '#888' }}
              axisLine={{ stroke: '#888' }}
              width={50}
            />
            <Tooltip 
              formatter={(value) => [`$${value}`, 'Price']}
              labelFormatter={(label) => `Date: ${label}`}
              contentStyle={{ 
                backgroundColor: 'rgba(0, 0, 0, 0.7)', 
                border: 'none', 
                borderRadius: '4px',
                color: 'white' 
              }}
            />
            <Line 
              type="monotone" 
              dataKey="price" 
              stroke="#f59e0b" 
              dot={false} 
              strokeWidth={2}
              activeDot={{ r: 4 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      
      <div className="flex justify-between items-center pt-2 border-t border-border">
        <div>
          <div className="text-xs text-muted-foreground">Current</div>
          <div className="text-md font-bold">${data.length > 0 ? data[data.length - 1].price.toFixed(2) : '0.00'}</div>
        </div>
        <div>
          <div className="text-xs text-muted-foreground">Change</div>
          {data.length > 1 && (
            <div className={`text-md font-bold ${(data[data.length - 1].price - data[0].price) >= 0 ? 'text-green-500' : 'text-red-500'}`}>
              {((data[data.length - 1].price - data[0].price) >= 0 ? '+' : '')}{(data[data.length - 1].price - data[0].price).toFixed(2)} 
              ({((data[data.length - 1].price - data[0].price) / data[0].price * 100).toFixed(2)}%)
            </div>
          )}
        </div>
      </div>
    </div>
  );
} 