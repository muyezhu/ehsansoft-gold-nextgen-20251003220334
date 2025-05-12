'use client';

import React, { useState, useRef, useCallback } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
  ReferenceArea,
  Brush
} from 'recharts';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { 
  TrendingUp, 
  ZoomIn, 
  ZoomOut, 
  Download, 
  ChevronLeft, 
  ChevronRight,
  PanelLeft,
  LineChart as LineChartIcon,
  BarChart as BarChartIcon,
  CandlestickChart,
  History
} from 'lucide-react';
import { cn } from '@/lib/utils';

// Define data types
export interface PriceDataPoint {
  date: Date | string;
  price: number;
  volume?: number;
  open?: number;
  high?: number;
  low?: number;
  close?: number;
  [key: string]: any; // For additional indicators
}

export interface IndicatorConfig {
  id: string;
  name: string;
  color: string;
  visible: boolean;
  period?: number;
  type: 'sma' | 'ema' | 'rsi' | 'macd' | 'bollinger' | 'volume';
}

export interface PriceChartProps {
  data: PriceDataPoint[];
  title?: string;
  description?: string;
  currencySymbol?: string;
  onTimeframeChange?: (timeframe: string) => void;
  onExportData?: () => void;
  className?: string;
  showVolume?: boolean;
  enableComparisons?: boolean;
  availableTimeframes?: string[];
  defaultTimeframe?: string;
  height?: number | string;
  width?: number | string;
  showGrid?: boolean;
  showLegend?: boolean;
  dateFormat?: string;
  chartTypes?: ('line' | 'area' | 'candle')[];
  defaultChartType?: 'line' | 'area' | 'candle';
  colorScheme?: {
    up: string;
    down: string;
    primary: string;
    grid: string;
    tooltip: string;
  };
  loading?: boolean;
}

const DEFAULT_TIMEFRAMES = ['1D', '1W', '1M', '3M', '6M', '1Y', 'YTD', 'ALL'];
const DEFAULT_CHART_TYPES = ['line', 'area', 'candle'];
const DEFAULT_COLOR_SCHEME = {
  up: '#10b981',    // green
  down: '#ef4444',  // red
  primary: '#6366f1', // indigo
  grid: '#e5e7eb',  // gray-200
  tooltip: '#ffffff', // white
};

const DEFAULT_INDICATORS = [
  { id: 'sma-20', name: 'SMA 20', color: '#8b5cf6', visible: false, period: 20, type: 'sma' as const },
  { id: 'sma-50', name: 'SMA 50', color: '#ec4899', visible: false, period: 50, type: 'sma' as const },
  { id: 'sma-200', name: 'SMA 200', color: '#f97316', visible: false, period: 200, type: 'sma' as const },
  { id: 'ema-9', name: 'EMA 9', color: '#0ea5e9', visible: false, period: 9, type: 'ema' as const },
  { id: 'volume', name: 'Volume', color: '#6b7280', visible: true, type: 'volume' as const },
];

// Calculate Simple Moving Average
const calculateSMA = (data: PriceDataPoint[], period: number, key: string = 'price') => {
  return data.map((point, index) => {
    if (index < period - 1) return { ...point, [`sma-${period}`]: null };
    
    const sum = data
      .slice(index - period + 1, index + 1)
      .reduce((acc, curr) => acc + (curr[key] || 0), 0);
    
    return { ...point, [`sma-${period}`]: sum / period };
  });
};

// Calculate Exponential Moving Average
const calculateEMA = (data: PriceDataPoint[], period: number, key: string = 'price') => {
  const k = 2 / (period + 1);
  let ema = data[0][key];
  
  return data.map((point, index) => {
    if (index === 0) return { ...point, [`ema-${period}`]: point[key] };
    
    ema = point[key] * k + ema * (1 - k);
    return { ...point, [`ema-${period}`]: ema };
  });
};

export function PriceChart({
  data,
  title = 'Price Chart',
  description,
  currencySymbol = '₺',
  onTimeframeChange,
  onExportData,
  className,
  showVolume = true,
  enableComparisons = false,
  availableTimeframes = DEFAULT_TIMEFRAMES,
  defaultTimeframe = '1M',
  height = 400,
  width = '100%',
  showGrid = true,
  showLegend = true,
  dateFormat = 'DD/MM/YYYY',
  chartTypes = DEFAULT_CHART_TYPES,
  defaultChartType = 'line',
  colorScheme = DEFAULT_COLOR_SCHEME,
  loading = false,
}: PriceChartProps) {
  const [timeframe, setTimeframe] = useState(defaultTimeframe);
  const [chartType, setChartType] = useState<'line' | 'area' | 'candle'>(defaultChartType);
  const [indicators, setIndicators] = useState<IndicatorConfig[]>(DEFAULT_INDICATORS);
  
  // Zoom functionality
  const [zoomState, setZoomState] = useState<{
    refAreaLeft: string | number | null;
    refAreaRight: string | number | null;
    zoomed: boolean;
  }>({
    refAreaLeft: null,
    refAreaRight: null,
    zoomed: false,
  });
  
  // Pan functionality
  const [panning, setPanning] = useState(false);
  const [panStart, setPanStart] = useState<number | null>(null);
  const chartRef = useRef<any>(null);
  
  // Process data with selected indicators
  const processedData = data.map(point => {
    // Convert date strings to Date objects if needed
    const dateObj = typeof point.date === 'string' ? new Date(point.date) : point.date;
    return {
      ...point,
      date: dateObj,
      formattedDate: dateObj instanceof Date 
        ? dateObj.toLocaleDateString(undefined, { 
            day: '2-digit', 
            month: '2-digit', 
            year: '2-digit' 
          }) 
        : point.date,
    };
  });
  
  // Apply indicators
  let enhancedData = [...processedData];
  
  indicators.forEach(indicator => {
    if (!indicator.visible) return;
    
    switch (indicator.type) {
      case 'sma':
        enhancedData = calculateSMA(enhancedData, indicator.period || 20);
        break;
      case 'ema':
        enhancedData = calculateEMA(enhancedData, indicator.period || 9);
        break;
      // Additional indicator calculations can be added here
    }
  });
  
  // Format price for display
  const formatPrice = (price: number) => {
    return `${currencySymbol}${price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };
  
  // Handle timeframe change
  const handleTimeframeChange = (value: string) => {
    setTimeframe(value);
    if (onTimeframeChange) {
      onTimeframeChange(value);
    }
    
    // Reset zoom when timeframe changes
    setZoomState({
      refAreaLeft: null,
      refAreaRight: null,
      zoomed: false,
    });
  };
  
  // Zoom handlers
  const handleZoomStart = (e: any) => {
    if (!e || zoomState.zoomed) return;
    setZoomState({
      ...zoomState,
      refAreaLeft: e.activeLabel,
    });
  };
  
  const handleZoomMove = (e: any) => {
    if (!e || !zoomState.refAreaLeft) return;
    setZoomState({
      ...zoomState,
      refAreaRight: e.activeLabel,
    });
  };
  
  const handleZoomEnd = () => {
    if (!zoomState.refAreaLeft || !zoomState.refAreaRight) {
      setZoomState({
        ...zoomState,
        refAreaLeft: null,
        refAreaRight: null,
      });
      return;
    }
    
    // Ensure left is before right
    let left = zoomState.refAreaLeft;
    let right = zoomState.refAreaRight;
    
    if (left > right) {
      [left, right] = [right, left];
    }
    
    // Zoom completed
    setZoomState({
      refAreaLeft: null,
      refAreaRight: null,
      zoomed: true,
    });
    
    // Apply domain constraints via the Brush component
    if (chartRef.current) {
      const leftIndex = enhancedData.findIndex(d => d.formattedDate === left);
      const rightIndex = enhancedData.findIndex(d => d.formattedDate === right);
      
      if (leftIndex >= 0 && rightIndex >= 0 && leftIndex !== rightIndex) {
        chartRef.current.brushIndex = [leftIndex, rightIndex];
      }
    }
  };
  
  // Reset zoom
  const handleResetZoom = () => {
    setZoomState({
      refAreaLeft: null,
      refAreaRight: null,
      zoomed: false,
    });
    
    if (chartRef.current) {
      chartRef.current.brushIndex = null;
    }
  };
  
  // Handle indicator toggle
  const toggleIndicator = (id: string) => {
    setIndicators(prev => 
      prev.map(ind => 
        ind.id === id ? { ...ind, visible: !ind.visible } : ind
      )
    );
  };
  
  // Export chart data as CSV
  const handleExportData = () => {
    if (onExportData) {
      onExportData();
      return;
    }
    
    // Default export implementation
    const headers = ['Date', 'Price'];
    
    // Add headers for visible indicators
    indicators.forEach(ind => {
      if (ind.visible) {
        headers.push(ind.name);
      }
    });
    
    // Create CSV content
    const csvContent = [
      headers.join(','),
      ...enhancedData.map(point => {
        const row = [
          point.formattedDate,
          point.price
        ];
        
        // Add data for visible indicators
        indicators.forEach(ind => {
          if (ind.visible) {
            row.push(point[ind.id] || '');
          }
        });
        
        return row.join(',');
      })
    ].join('\n');
    
    // Create and trigger download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.href = url;
    link.setAttribute('download', `gold-price-data-${timeframe}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-2 border border-gray-200 rounded-md shadow-sm">
          <p className="text-sm font-medium">{label}</p>
          
          {payload.map((entry: any, index: number) => {
            // Skip hidden indicators
            const indicator = indicators.find(ind => ind.id === entry.dataKey);
            if (indicator && !indicator.visible) return null;
            
            // Format the value
            const value = typeof entry.value === 'number' 
              ? entry.dataKey === 'volume' 
                ? entry.value.toLocaleString()
                : formatPrice(entry.value)
              : entry.value;
            
            if (!value) return null;
            
            return (
              <p 
                key={`tooltip-${index}`} 
                className="text-sm"
                style={{ color: entry.color }}
              >
                <span className="font-medium">{entry.name || entry.dataKey}: </span>
                {value}
              </p>
            );
          })}
        </div>
      );
    }
    
    return null;
  };
  
  return (
    <Card className={cn("w-full", className)}>
      <CardHeader className="space-y-0 pb-2">
        <div className="flex justify-between items-center">
          <div>
            <CardTitle>{title}</CardTitle>
            {description && <CardDescription>{description}</CardDescription>}
          </div>
          
          <div className="flex space-x-2">
            {/* Chart Type Selector */}
            <div className="hidden md:flex space-x-1">
              {chartTypes.includes('line') && (
                <Button 
                  variant={chartType === 'line' ? "default" : "outline"} 
                  size="icon" 
                  onClick={() => setChartType('line')}
                  className="h-8 w-8"
                >
                  <LineChartIcon className="h-4 w-4" />
                </Button>
              )}
              
              {chartTypes.includes('area') && (
                <Button 
                  variant={chartType === 'area' ? "default" : "outline"} 
                  size="icon" 
                  onClick={() => setChartType('area')}
                  className="h-8 w-8"
                >
                  <BarChartIcon className="h-4 w-4" />
                </Button>
              )}
              
              {chartTypes.includes('candle') && (
                <Button 
                  variant={chartType === 'candle' ? "default" : "outline"} 
                  size="icon" 
                  onClick={() => setChartType('candle')}
                  className="h-8 w-8"
                >
                  <CandlestickChart className="h-4 w-4" />
                </Button>
              )}
            </div>
            
            {/* Export Button */}
            <Button 
              variant="outline" 
              size="icon" 
              onClick={handleExportData}
              className="h-8 w-8"
            >
              <Download className="h-4 w-4" />
            </Button>
          </div>
        </div>
        
        {/* Time Period Selection */}
        <div className="flex items-center justify-between pt-4">
          <div className="flex flex-wrap gap-1">
            {availableTimeframes.map((tf) => (
              <Badge 
                key={tf}
                variant={timeframe === tf ? "default" : "outline"}
                className="cursor-pointer"
                onClick={() => handleTimeframeChange(tf)}
              >
                {tf}
              </Badge>
            ))}
          </div>
          
          {/* Indicators and Zoom Controls */}
          <div className="flex items-center space-x-2">
            {/* Technical Indicators Dropdown */}
            <Select>
              <SelectTrigger className="w-[180px] h-8 flex-shrink-0">
                <SelectValue placeholder="Technical Indicators" />
              </SelectTrigger>
              <SelectContent>
                {indicators.map((indicator) => (
                  <SelectItem key={indicator.id} value={indicator.id}>
                    <div className="flex items-center justify-between w-full">
                      <div className="flex items-center gap-2">
                        <div 
                          className="w-3 h-3 rounded-full" 
                          style={{ backgroundColor: indicator.color }}
                        />
                        <span>{indicator.name}</span>
                      </div>
                      <Switch 
                        checked={indicator.visible}
                        onCheckedChange={() => toggleIndicator(indicator.id)}
                      />
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            {/* Zoom Controls */}
            <div className="flex items-center space-x-1">
              <Button 
                variant="outline" 
                size="icon" 
                onClick={() => handleResetZoom()}
                disabled={!zoomState.zoomed}
                className="h-8 w-8"
              >
                <History className="h-4 w-4" />
              </Button>
              <Button 
                variant="outline" 
                size="icon" 
                className="h-8 w-8"
                onClick={() => {
                  // This button visually indicates zoom mode is active
                  // Actual zooming is handled by chart interactions
                }}
              >
                <ZoomIn className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        {/* Loading state */}
        {loading ? (
          <div className="flex items-center justify-center h-[400px]">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          </div>
        ) : (
          <div className="h-[400px] w-full">
            {/* Conditional Rendering based on Chart Type */}
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={enhancedData}
                onMouseDown={handleZoomStart}
                onMouseMove={handleZoomMove}
                onMouseUp={handleZoomEnd}
                ref={chartRef}
              >
                {showGrid && (
                  <CartesianGrid 
                    strokeDasharray="3 3" 
                    vertical={true} 
                    stroke={colorScheme.grid}
                  />
                )}
                
                <XAxis 
                  dataKey="formattedDate" 
                  tick={{ fontSize: 10 }}
                  tickLine={{ stroke: colorScheme.grid }}
                  axisLine={{ stroke: colorScheme.grid }}
                />
                
                <YAxis 
                  domain={['auto', 'auto']}
                  tick={{ fontSize: 10 }}
                  tickFormatter={(value) => `${value}`}
                  tickLine={{ stroke: colorScheme.grid }}
                  axisLine={{ stroke: colorScheme.grid }}
                  tickCount={10}
                />
                
                <Tooltip content={<CustomTooltip />} />
                
                {showLegend && (
                  <Legend 
                    verticalAlign="top" 
                    height={36}
                  />
                )}
                
                {/* Main Price Line */}
                <Line
                  type="monotone"
                  dataKey="price"
                  stroke={colorScheme.primary}
                  dot={false}
                  strokeWidth={2}
                  isAnimationActive={false}
                  name="Price"
                />
                
                {/* Technical Indicators */}
                {indicators.map((indicator) => {
                  if (!indicator.visible) return null;
                  
                  if (indicator.type === 'sma' || indicator.type === 'ema') {
                    return (
                      <Line
                        key={indicator.id}
                        type="monotone"
                        dataKey={indicator.id}
                        stroke={indicator.color}
                        dot={false}
                        strokeWidth={1.5}
                        isAnimationActive={false}
                        name={indicator.name}
                      />
                    );
                  }
                  
                  return null;
                })}
                
                {/* Zoom Area */}
                {zoomState.refAreaLeft && zoomState.refAreaRight && (
                  <ReferenceArea
                    x1={zoomState.refAreaLeft}
                    x2={zoomState.refAreaRight}
                    strokeOpacity={0.3}
                    fill={colorScheme.primary}
                    fillOpacity={0.2}
                  />
                )}
                
                {/* Interactive Brush for time selection */}
                <Brush
                  dataKey="formattedDate"
                  height={30}
                  stroke={colorScheme.primary}
                  tickFormatter={() => ''}
                  startIndex={zoomState.zoomed ? undefined : Math.max(0, enhancedData.length - 30)}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
      
      {/* Volume Chart (if enabled) */}
      {showVolume && indicators.find(ind => ind.id === 'volume')?.visible && (
        <CardContent className="pt-0">
          <div className="h-[100px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={enhancedData}
                margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
              >
                <XAxis 
                  dataKey="formattedDate" 
                  hide 
                />
                
                <YAxis 
                  orientation="right"
                  tick={{ fontSize: 10 }}
                  tickFormatter={(value) => 
                    value >= 1000000 
                      ? `${(value / 1000000).toFixed(1)}M` 
                      : value >= 1000 
                        ? `${(value / 1000).toFixed(1)}K` 
                        : value.toString()
                  }
                  tickCount={3}
                />
                
                <Tooltip content={<CustomTooltip />} />
                
                <Line
                  type="monotone"
                  dataKey="volume"
                  name="Volume"
                  stroke="#6b7280"
                  strokeWidth={1}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      )}
    </Card>
  );
} 