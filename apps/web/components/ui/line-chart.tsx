"use client";

import React from 'react';
import {
  LineChart as RechartsLineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart
} from '@/lib/dynamic-recharts';

export interface DataPoint {
  date: string | Date;
  value: number;
}

interface LineChartProps {
  data: DataPoint[];
  width?: number;
  height?: number;
  lineColor?: string;
  fillColor?: string;
  showGrid?: boolean;
  showAxis?: boolean;
  showTooltip?: boolean;
  yAxisLabel?: string;
  xAxisLabel?: string;
  className?: string;
  tooltipFormatter?: (value: number) => string;
  dateFormatter?: (date: string | Date) => string;
}

// Custom tooltip component for Recharts
const CustomTooltip = ({ active, payload, label, tooltipFormatter, dateFormatter }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white p-2 rounded shadow-md border border-gray-200">
        <p className="font-medium text-sm">{dateFormatter?.(label) || label}</p>
        <p className="text-primary font-bold">
          {tooltipFormatter?.(payload[0].value) || payload[0].value}
        </p>
      </div>
    );
  }

  return null;
};

export function LineChart({
  data,
  width = 600,
  height = 300,
  lineColor = '#4f46e5',
  fillColor = 'rgba(79, 70, 229, 0.1)',
  showGrid = true,
  showAxis = true,
  showTooltip = true,
  yAxisLabel,
  xAxisLabel,
  className = '',
  tooltipFormatter = (value) => value.toLocaleString(),
  dateFormatter = (date) => new Date(date).toLocaleDateString()
}: LineChartProps) {
  // Transform data format if needed
  const chartData = data.map(item => ({
    name: item.date,
    value: item.value
  }));

  return (
    <div className={`w-full h-full ${className}`} style={{ width, height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={chartData}
          margin={{
            top: 10,
            right: 30,
            left: 20,
            bottom: 30,
          }}
        >
          {showGrid && <CartesianGrid strokeDasharray="3 3" vertical={false} />}
          
          {showAxis && (
            <>
              <XAxis 
                dataKey="name" 
                tick={{ fontSize: 12 }} 
                tickFormatter={dateFormatter}
                label={xAxisLabel ? { value: xAxisLabel, position: 'insideBottom', offset: -10 } : undefined}
              />
              <YAxis 
                tick={{ fontSize: 12 }}
                tickFormatter={tooltipFormatter}
                label={yAxisLabel ? { value: yAxisLabel, angle: -90, position: 'insideLeft' } : undefined}
              />
            </>
          )}
          
          {showTooltip && (
            <Tooltip 
              content={<CustomTooltip tooltipFormatter={tooltipFormatter} dateFormatter={dateFormatter} />}
            />
          )}
          
          <Area 
            type="monotone" 
            dataKey="value" 
            stroke={lineColor} 
            fill={fillColor} 
            strokeWidth={2}
            activeDot={{ r: 6 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
} 