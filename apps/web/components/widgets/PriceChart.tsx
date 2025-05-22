'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { WidgetConfig } from '@/lib/dashboard/dashboard-context';
import { DynamicLineChart } from '@/lib/dynamic-components';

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
      value: basePrice + randomFactor,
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
      
      <div className="h-[200px] w-full">
        <DynamicLineChart 
          data={data}
          height={200}
          width="100%"
          lineColor="#f59e0b"
          fillColor="rgba(245, 158, 11, 0.1)"
          tooltipFormatter={(value) => `$${value.toFixed(2)}`}
        />
      </div>
      
      <div className="flex justify-between items-center pt-2 border-t border-border">
        <div>
          <div className="text-xs text-muted-foreground">Current</div>
          <div className="text-md font-bold">${data.length > 0 ? data[data.length - 1].value.toFixed(2) : '0.00'}</div>
        </div>
        <div>
          <div className="text-xs text-muted-foreground">Change</div>
          {data.length > 1 && (
            <div className={`text-md font-bold ${(data[data.length - 1].value - data[0].value) >= 0 ? 'text-green-500' : 'text-red-500'}`}>
              {((data[data.length - 1].value - data[0].value) >= 0 ? '+' : '')}{(data[data.length - 1].value - data[0].value).toFixed(2)} 
              ({((data[data.length - 1].value - data[0].value) / data[0].value * 100).toFixed(2)}%)
            </div>
          )}
        </div>
      </div>
    </div>
  );
} 