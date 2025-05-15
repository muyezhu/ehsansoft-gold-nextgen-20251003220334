'use client';

import React, { useState, useEffect, useMemo } from 'react';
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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { WidgetConfig } from '@/lib/dashboard/dashboard-context';
import { useWebSocket } from '@/hooks/useWebSocket';

interface PortfolioChartWidgetProps {
  widget: WidgetConfig;
}

interface PortfolioDataPoint {
  date: string;
  value: number;
  gold: number;
  fiat: number;
  crypto?: number;
}

export function PortfolioChartWidget({ widget }: PortfolioChartWidgetProps) {
  const [timeframe, setTimeframe] = useState<string>(widget.settings?.period || '1w');
  const [data, setData] = useState<PortfolioDataPoint[]>([]);
  const [currentValue, setCurrentValue] = useState<number>(0);
  const [previousValue, setPreviousValue] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  
  // Setup WebSocket connection for real-time updates
  const wsEndpoint = process.env.NEXT_PUBLIC_WS_ENDPOINT || 'wss://api.melligold.com/ws';
  const { lastMessage, sendMessage, isConnected } = useWebSocket<{
    type: string;
    data: {
      portfolioValue: number;
      goldValue: number;
      fiatValue: number;
      cryptoValue?: number;
      timestamp: number;
    }
  }>(wsEndpoint, {
    onOpen: () => {
      // Subscribe to portfolio updates channel
      sendMessage({
        type: 'subscribe',
        channel: 'portfolio-updates',
        userId: widget.settings?.userId || 'current' // 'current' will use the logged-in user
      });
    }
  });

  // Handle incoming WebSocket messages
  useEffect(() => {
    if (lastMessage?.type === 'portfolio-update') {
      const newDataPoint: PortfolioDataPoint = {
        date: new Date(lastMessage.data.timestamp).toLocaleDateString('en-US', { 
          month: 'short', 
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        }),
        value: lastMessage.data.portfolioValue,
        gold: lastMessage.data.goldValue,
        fiat: lastMessage.data.fiatValue,
        crypto: lastMessage.data.cryptoValue
      };
      
      // Update current value
      setCurrentValue(lastMessage.data.portfolioValue);
      
      // Add new data point (capping at 100 points to prevent too much data)
      setData(prevData => {
        const newData = [...prevData, newDataPoint];
        if (newData.length > 100) {
          return newData.slice(-100);
        }
        return newData;
      });
    }
  }, [lastMessage]);

  // Initial data fetch based on selected timeframe
  useEffect(() => {
    async function fetchPortfolioHistory() {
      setIsLoading(true);
      try {
        // Calculate date range based on timeframe
        const endDate = new Date();
        const startDate = new Date();
        
        switch(timeframe) {
          case '1d':
            startDate.setDate(endDate.getDate() - 1);
            break;
          case '1w':
            startDate.setDate(endDate.getDate() - 7);
            break;
          case '1m':
            startDate.setMonth(endDate.getMonth() - 1);
            break;
          case '3m':
            startDate.setMonth(endDate.getMonth() - 3);
            break;
          case '1y':
            startDate.setFullYear(endDate.getFullYear() - 1);
            break;
          default:
            startDate.setDate(endDate.getDate() - 7);
        }
        
        // Format dates for API
        const formattedStartDate = startDate.toISOString().split('T')[0];
        const formattedEndDate = endDate.toISOString().split('T')[0];
        
        // Fetch data from API
        const response = await fetch(`/api/dashboard/portfolio-history?start=${formattedStartDate}&end=${formattedEndDate}&interval=${timeframe}`);
        
        if (!response.ok) {
          throw new Error('Failed to fetch portfolio history');
        }
        
        const result = await response.json();
        
        // Transform data
        const transformedData: PortfolioDataPoint[] = result.data.map((item: any) => ({
          date: new Date(item.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          value: item.portfolioValue,
          gold: item.goldValue,
          fiat: item.fiatValue,
          crypto: item.cryptoValue
        }));
        
        setData(transformedData);
        
        // Set current and previous values for calculating change
        if (transformedData.length > 0) {
          setCurrentValue(transformedData[transformedData.length - 1].value);
          setPreviousValue(transformedData[0].value);
        }
      } catch (error) {
        console.error('Error fetching portfolio history:', error);
        // Use mock data if API fails
        generateMockData();
      } finally {
        setIsLoading(false);
      }
    }
    
    fetchPortfolioHistory();
  }, [timeframe, widget.settings?.period]);
  
  // Generate mock data for testing or when API fails
  const generateMockData = () => {
    let days: number = 7;
    
    switch(timeframe) {
      case '1d': days = 1; break;
      case '1w': days = 7; break;
      case '1m': days = 30; break;
      case '3m': days = 90; break;
      case '1y': days = 365; break;
      default: days = 7;
    }
    
    const mockData: PortfolioDataPoint[] = [];
    const today = new Date();
    let baseValue = 50000000; // Base value in Tomans
    
    for (let i = days; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      
      // Create some realistic fluctuations based on sine wave + random noise
      const fluctuation = Math.sin(i / 10) * 5000000 + (Math.random() * 2000000 - 1000000);
      const value = baseValue + fluctuation;
      
      // Divide total value into gold and fiat components
      const goldRatio = 0.6 + (Math.random() * 0.1 - 0.05); // Gold is ~60% of portfolio with slight variations
      const goldValue = value * goldRatio;
      const fiatValue = value * (1 - goldRatio);
      
      mockData.push({
        date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        value: value,
        gold: goldValue,
        fiat: fiatValue
      });
      
      // Slight upward trend for the base value (0.2% daily growth on average)
      baseValue *= 1.002;
    }
    
    setData(mockData);
    
    // Set current and previous values
    if (mockData.length > 0) {
      setCurrentValue(mockData[mockData.length - 1].value);
      setPreviousValue(mockData[0].value);
    }
  };
  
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
      
      {isLoading ? (
        <div className="h-[200px] w-full flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
        </div>
      ) : (
        <div className="h-[200px] w-full">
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
                tickFormatter={(value) => `${Math.round(value / 1000000)}M`}
                tickLine={{ stroke: '#888' }}
                axisLine={{ stroke: '#888' }}
                width={50}
              />
              <Tooltip 
                formatter={(value: number) => [formatCurrency(value), 'ارزش']}
                labelFormatter={(label) => `تاریخ: ${label}`}
                contentStyle={{ 
                  backgroundColor: 'rgba(0, 0, 0, 0.7)', 
                  border: 'none', 
                  borderRadius: '4px',
                  color: 'white',
                  textAlign: 'right',
                  direction: 'rtl'
                }}
              />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="value" 
                name="کل دارایی"
                stroke="#10b981" 
                dot={false} 
                strokeWidth={2}
                activeDot={{ r: 4 }}
              />
              <Line 
                type="monotone" 
                dataKey="gold" 
                name="طلا"
                stroke="#f59e0b" 
                dot={false} 
                strokeWidth={1.5}
                activeDot={{ r: 3 }}
              />
              <Line 
                type="monotone" 
                dataKey="fiat" 
                name="پول نقد"
                stroke="#3b82f6" 
                dot={false} 
                strokeWidth={1.5}
                activeDot={{ r: 3 }}
              />
              {data[0]?.crypto && (
                <Line 
                  type="monotone" 
                  dataKey="crypto" 
                  name="ارز دیجیتال"
                  stroke="#8b5cf6" 
                  dot={false} 
                  strokeWidth={1.5}
                  activeDot={{ r: 3 }}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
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