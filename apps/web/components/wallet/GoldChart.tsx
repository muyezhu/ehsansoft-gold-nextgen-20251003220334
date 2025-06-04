import React, { useState } from 'react';
import { TrendingUp } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from '@/lib/dynamic-recharts';
import type { PriceMessage } from '@/lib/services/websocket';

interface ChartData {
  name: string;
  price: number;
}

interface GoldChartProps {
  priceData: PriceMessage[] | any[]; // Accept any array for flexibility
  timeframe?: '1D' | '1W' | '1M' | '1Y';
}

export function GoldChart({ priceData, timeframe = '1D' }: GoldChartProps) {
  const [selectedTimeframe, setSelectedTimeframe] = useState<'1D' | '1W' | '1M' | '1Y'>(timeframe);
  
  // Transform price data into chart format
  const chartData: ChartData[] = priceData ? 
    priceData.map((item: any) => ({
      name: typeof item.timestamp === 'string' 
        ? new Date(item.timestamp).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })
        : item.time || '',
      price: item.price || 0,
    })) : [];
  
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-5 md:p-6 mb-4 sm:mb-5 md:mb-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-3 md:mb-4">
        <div className="flex items-center mb-3 sm:mb-0">
          <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 ml-2 text-primary" />
          <h2 className="font-bold text-dark-500 text-base sm:text-lg">نمودار قیمت طلا</h2>
        </div>
        <div className="flex space-x-1 sm:space-x-2 space-x-reverse">
          {(['1D', '1W', '1M', '1Y'] as const).map((period) => (
            <button
              key={period}
              onClick={() => setSelectedTimeframe(period)}
              className={`px-2 sm:px-3 py-1 text-xs rounded-lg ${
                selectedTimeframe === period
                  ? 'bg-primary text-white'
                  : 'bg-gray-100 text-gray-600'
              }`}
            >
              {period}
            </button>
          ))}
        </div>
      </div>
      
      <div className="h-48 sm:h-56 md:h-64">
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis 
                dataKey="name" 
                stroke="#718096" 
                fontSize={10} 
                tickLine={false} 
                axisLine={false} 
                tick={{ fontSize: 10 }}
                tickFormatter={(value) => value.toString()}
              />
              <YAxis 
                stroke="#718096" 
                fontSize={10} 
                tickLine={false} 
                axisLine={false} 
                tickFormatter={(value) => `${value.toLocaleString()}`}
                width={40} 
              />
              <Tooltip 
                formatter={(value: number) => [`${value.toLocaleString()} تومان`, 'قیمت']}
                labelFormatter={(label) => `زمان: ${label}`}
                contentStyle={{ direction: 'rtl', textAlign: 'right', borderRadius: '0.5rem' }}
              />
              <Line
                type="monotone"
                dataKey="price"
                stroke="#7c3aed"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 6, fill: '#7c3aed', stroke: '#fff', strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex items-center justify-center h-full text-gray-400">
            اطلاعات نمودار در دسترس نیست
          </div>
        )}
      </div>
    </div>
  );
} 