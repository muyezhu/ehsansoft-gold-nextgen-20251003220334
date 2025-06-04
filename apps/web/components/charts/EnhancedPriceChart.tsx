'use client';

import React, { useState, useEffect } from 'react';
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
  Area,
  ComposedChart,
  Bar
} from '@/lib/dynamic-recharts';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  TrendingUp,
  ZoomIn,
  ZoomOut,
  Download,
  RefreshCw,
  AlertTriangle,
  Info
} from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Slider } from '@/components/ui/slider';
import { 
  calculateSMA, 
  calculateEMA, 
  calculateRSI, 
  calculateMACD, 
  calculateBollingerBands,
  calculateATR,
  calculateIchimokuCloud,
  calculateOBV,
  calculateFibonacciLevels
} from '@/lib/chart-indicators';
import { PriceDataPoint } from '@/components/charts/PriceChart';
import { cn } from '@/lib/utils';

export interface IndicatorConfig {
  id: string;
  name: string;
  type: 'sma' | 'ema' | 'rsi' | 'macd' | 'bollinger' | 'atr' | 'ichimoku' | 'obv' | 'fibonacci' | 'volume';
  color: string;
  visible: boolean;
  period?: number;
  settings?: Record<string, any>;
}

export interface EnhancedPriceChartProps {
  data: PriceDataPoint[];
  title?: string;
  description?: string;
  currencySymbol?: string;
  className?: string;
  loading?: boolean;
  height?: number | string;
  width?: number | string;
  onTimeframeChange?: (timeframe: string) => void;
  availableTimeframes?: string[];
  defaultTimeframe?: string;
  showVolume?: boolean;
  defaultIndicators?: IndicatorConfig[];
}

const DEFAULT_TIMEFRAMES = ['1D', '1W', '1M', '3M', '6M', '1Y', 'ALL'];

const DEFAULT_INDICATORS: IndicatorConfig[] = [
  { id: 'sma-20', name: 'SMA 20', type: 'sma', color: '#8b5cf6', visible: false, period: 20 },
  { id: 'sma-50', name: 'SMA 50', type: 'sma', color: '#ec4899', visible: false, period: 50 },
  { id: 'sma-200', name: 'SMA 200', type: 'sma', color: '#f97316', visible: false, period: 200 },
  { id: 'ema-9', name: 'EMA 9', type: 'ema', color: '#0ea5e9', visible: false, period: 9 },
  { id: 'ema-21', name: 'EMA 21', type: 'ema', color: '#14b8a6', visible: false, period: 21 },
  { id: 'rsi-14', name: 'RSI 14', type: 'rsi', color: '#f43f5e', visible: false, period: 14 },
  { id: 'macd', name: 'MACD', type: 'macd', color: '#6366f1', visible: false, settings: { fastPeriod: 12, slowPeriod: 26, signalPeriod: 9 } },
  { id: 'bollinger-20', name: 'Bollinger Bands', type: 'bollinger', color: '#64748b', visible: false, period: 20, settings: { stdDev: 2 } },
  { id: 'volume', name: 'Volume', type: 'volume', color: '#94a3b8', visible: true },
  { id: 'atr-14', name: 'ATR 14', type: 'atr', color: '#fbbf24', visible: false, period: 14 },
  { id: 'ichimoku', name: 'Ichimoku Cloud', type: 'ichimoku', color: '#2dd4bf', visible: false },
  { id: 'obv', name: 'On-Balance Volume', type: 'obv', color: '#a855f7', visible: false },
  { id: 'fibonacci', name: 'Fibonacci Levels', type: 'fibonacci', color: '#f59e0b', visible: false },
];

export function EnhancedPriceChart({
  data,
  title = 'Price Chart',
  description,
  currencySymbol = '₺',
  className,
  loading = false,
  height = 500,
  width = '100%',
  onTimeframeChange,
  availableTimeframes = DEFAULT_TIMEFRAMES,
  defaultTimeframe = '1M',
  showVolume = true,
  defaultIndicators = DEFAULT_INDICATORS,
}: EnhancedPriceChartProps) {
  const [timeframe, setTimeframe] = useState(defaultTimeframe);
  const [indicators, setIndicators] = useState<IndicatorConfig[]>(defaultIndicators);
  const [chartData, setChartData] = useState<PriceDataPoint[]>([]);
  const [activeTab, setActiveTab] = useState<string>('price');
  const [showGridLines, setShowGridLines] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fibonacciLevels, setFibonacciLevels] = useState<Record<string, number> | null>(null);

  // Process data with indicators when data or indicators change
  useEffect(() => {
    if (!data || data.length === 0) {
      setChartData([]);
      setError("No data available");
      return;
    }

    try {
      setError(null);
      let processedData = [...data];

      // Apply technical indicators based on what's enabled
      indicators.forEach(indicator => {
        if (!indicator.visible) return;

        switch (indicator.type) {
          case 'sma':
            processedData = calculateSMA(processedData, indicator.period || 20);
            break;
          case 'ema':
            processedData = calculateEMA(processedData, indicator.period || 9);
            break;
          case 'rsi':
            processedData = calculateRSI(processedData, indicator.period || 14);
            break;
          case 'macd': {
            const settings = indicator.settings || { fastPeriod: 12, slowPeriod: 26, signalPeriod: 9 };
            processedData = calculateMACD(
              processedData, 
              settings.fastPeriod, 
              settings.slowPeriod, 
              settings.signalPeriod
            );
            break;
          }
          case 'bollinger': {
            const settings = indicator.settings || { stdDev: 2 };
            processedData = calculateBollingerBands(
              processedData, 
              indicator.period || 20, 
              settings.stdDev
            );
            break;
          }
          case 'atr':
            processedData = calculateATR(processedData, indicator.period || 14);
            break;
          case 'ichimoku':
            processedData = calculateIchimokuCloud(processedData);
            break;
          case 'obv':
            processedData = calculateOBV(processedData);
            break;
          case 'fibonacci':
            // Calculate Fibonacci levels for the entire dataset
            if (processedData.length > 0) {
              const prices = processedData.map(p => p.price);
              const highestPrice = Math.max(...prices);
              const lowestPrice = Math.min(...prices);
              setFibonacciLevels(calculateFibonacciLevels(highestPrice, lowestPrice));
            }
            break;
        }
      });

      setChartData(processedData);
    } catch (err) {
      console.error('Error processing chart data:', err);
      setError('Error processing chart data');
    }
  }, [data, indicators]);

  // Handle timeframe change
  const handleTimeframeChange = (value: string) => {
    setTimeframe(value);
    if (onTimeframeChange) {
      onTimeframeChange(value);
    }
  };

  // Toggle indicator visibility
  const toggleIndicator = (id: string) => {
    setIndicators(prevIndicators => 
      prevIndicators.map(indicator => 
        indicator.id === id 
          ? { ...indicator, visible: !indicator.visible } 
          : indicator
      )
    );
  };

  // Format price for display
  const formatPrice = (price: number) => {
    return `${currencySymbol}${price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  // Tooltip component for the chart
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload || payload.length === 0) return null;
    
    // Primary data point
    const primaryPoint = payload[0].payload;
    
    return (
      <div className="bg-white p-3 border rounded shadow-md text-sm">
        <p className="font-semibold mb-1">{new Date(primaryPoint.date).toLocaleDateString()}</p>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1">
          <span className="text-gray-600">Price:</span>
          <span className="font-medium">{formatPrice(primaryPoint.price)}</span>
          
          {primaryPoint.volume && showVolume && (
            <>
              <span className="text-gray-600">Volume:</span>
              <span className="font-medium">{primaryPoint.volume.toLocaleString()}</span>
            </>
          )}
          
          {/* Show enabled indicators */}
          {indicators
            .filter(indicator => indicator.visible && primaryPoint[indicator.id] !== undefined)
            .map(indicator => (
              <React.Fragment key={indicator.id}>
                <span className="text-gray-600">{indicator.name}:</span>
                <span className="font-medium" style={{ color: indicator.color }}>
                  {typeof primaryPoint[indicator.id] === 'number' 
                    ? primaryPoint[indicator.id].toFixed(2) 
                    : primaryPoint[indicator.id]}
                </span>
              </React.Fragment>
            ))}
            
          {/* Special handling for MACD components */}
          {indicators.find(i => i.type === 'macd' && i.visible) && primaryPoint.macd !== undefined && (
            <>
              <span className="text-gray-600">MACD:</span>
              <span className="font-medium" style={{ color: '#6366f1' }}>
                {primaryPoint.macd ? primaryPoint.macd.toFixed(2) : 'N/A'}
              </span>
              
              <span className="text-gray-600">Signal:</span>
              <span className="font-medium" style={{ color: '#f43f5e' }}>
                {primaryPoint.macdSignal ? primaryPoint.macdSignal.toFixed(2) : 'N/A'}
              </span>
              
              <span className="text-gray-600">Histogram:</span>
              <span className="font-medium" style={{ 
                color: primaryPoint.macdHistogram > 0 ? '#10b981' : '#ef4444'
              }}>
                {primaryPoint.macdHistogram ? primaryPoint.macdHistogram.toFixed(2) : 'N/A'}
              </span>
            </>
          )}
          
          {/* Bollinger Bands */}
          {indicators.find(i => i.type === 'bollinger' && i.visible) && primaryPoint.bollingerUpper !== undefined && (
            <>
              <span className="text-gray-600">Upper Band:</span>
              <span className="font-medium">
                {primaryPoint.bollingerUpper ? formatPrice(primaryPoint.bollingerUpper) : 'N/A'}
              </span>
              
              <span className="text-gray-600">Middle Band:</span>
              <span className="font-medium">
                {primaryPoint.bollingerMiddle ? formatPrice(primaryPoint.bollingerMiddle) : 'N/A'}
              </span>
              
              <span className="text-gray-600">Lower Band:</span>
              <span className="font-medium">
                {primaryPoint.bollingerLower ? formatPrice(primaryPoint.bollingerLower) : 'N/A'}
              </span>
            </>
          )}
        </div>
      </div>
    );
  };

  // Render the chart
  const renderPriceChart = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="w-8 h-8 text-primary/50 animate-spin" />
        </div>
      );
    }

    if (error || !chartData || chartData.length === 0) {
      return (
        <div className="flex items-center justify-center h-64 flex-col">
          <AlertTriangle className="w-8 h-8 text-amber-500 mb-2" />
          <p className="text-muted-foreground">{error || 'No data available'}</p>
        </div>
      );
    }

    return (
      <ResponsiveContainer width="100%" height={height}>
        <ComposedChart data={chartData} margin={{ top: 10, right: 30, left: 10, bottom: 5 }}>
          {showGridLines && <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />}
          
          <XAxis 
            dataKey="date" 
            tickFormatter={(date) => {
              if (typeof date === 'string') return date;
              return new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
            }}
            tick={{ fontSize: 12 }}
          />
          
          <YAxis 
            tickFormatter={(value) => `${currencySymbol}${value.toLocaleString()}`}
            domain={['auto', 'auto']}
            tick={{ fontSize: 12 }}
          />
          
          <Tooltip content={<CustomTooltip />} />
          <Legend />
          
          {/* Base price line */}
          <Line 
            type="monotone" 
            dataKey="price" 
            stroke="#3b82f6" 
            dot={false} 
            name="Price"
            strokeWidth={2}
          />
          
          {/* Render SMA lines */}
          {indicators
            .filter(indicator => indicator.visible && indicator.type === 'sma')
            .map(indicator => (
              <Line
                key={indicator.id}
                type="monotone"
                dataKey={indicator.id}
                stroke={indicator.color}
                dot={false}
                name={indicator.name}
                strokeWidth={1.5}
              />
            ))}
            
          {/* Render EMA lines */}
          {indicators
            .filter(indicator => indicator.visible && indicator.type === 'ema')
            .map(indicator => (
              <Line
                key={indicator.id}
                type="monotone"
                dataKey={indicator.id}
                stroke={indicator.color}
                dot={false}
                name={indicator.name}
                strokeWidth={1.5}
              />
            ))}
            
          {/* Render Bollinger Bands */}
          {indicators
            .filter(indicator => indicator.visible && indicator.type === 'bollinger')
            .map(indicator => (
              <React.Fragment key={indicator.id}>
                <Line
                  type="monotone"
                  dataKey="bollingerUpper"
                  stroke={indicator.color}
                  strokeDasharray="3 3"
                  dot={false}
                  name="Bollinger Upper"
                />
                <Line
                  type="monotone"
                  dataKey="bollingerMiddle"
                  stroke={indicator.color}
                  dot={false}
                  name="Bollinger Middle"
                />
                <Line
                  type="monotone"
                  dataKey="bollingerLower"
                  stroke={indicator.color}
                  strokeDasharray="3 3"
                  dot={false}
                  name="Bollinger Lower"
                />
              </React.Fragment>
            ))}
            
          {/* Render Ichimoku Cloud components */}
          {indicators
            .filter(indicator => indicator.visible && indicator.type === 'ichimoku')
            .map(indicator => (
              <React.Fragment key={indicator.id}>
                <Line
                  type="monotone"
                  dataKey="tenkanSen"
                  stroke="#ef4444"
                  dot={false}
                  name="Tenkan-sen"
                />
                <Line
                  type="monotone"
                  dataKey="kijunSen"
                  stroke="#3b82f6"
                  dot={false}
                  name="Kijun-sen"
                />
                <Area
                  type="monotone"
                  dataKey="senkouSpanA"
                  stroke="transparent"
                  fill="#10b98140"
                  name="Senkou Span A"
                />
                <Area
                  type="monotone"
                  dataKey="senkouSpanB"
                  stroke="transparent"
                  fill="#ef444430"
                  name="Senkou Span B"
                />
                <Line
                  type="monotone"
                  dataKey="chikouSpan"
                  stroke="#a855f7"
                  dot={false}
                  name="Chikou Span"
                />
              </React.Fragment>
            ))}
            
          {/* Render Fibonacci levels if enabled */}
          {indicators.find(i => i.type === 'fibonacci' && i.visible) && fibonacciLevels && (
            Object.entries(fibonacciLevels).map(([level, value]) => (
              <ReferenceLine 
                key={level} 
                y={value} 
                stroke="#f59e0b" 
                strokeDasharray="3 3" 
                label={{ value: `${level.replace('level', '')}%`, position: 'right', fill: '#f59e0b' }} 
              />
            ))
          )}
          
          {/* Render volume bars at the bottom if enabled */}
          {showVolume && indicators.find(i => i.id === 'volume' && i.visible) && (
            <Bar 
              dataKey="volume" 
              fill="#94a3b878" 
              yAxisId={1} 
              name="Volume" 
              barSize={5}
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>
    );
  };

  // Render RSI chart
  const renderRSIChart = () => {
    if (!chartData || chartData.length === 0 || !chartData[0].rsi) {
      return (
        <div className="flex items-center justify-center h-24 my-4">
          <p className="text-muted-foreground">Enable RSI indicator to view this chart</p>
        </div>
      );
    }

    return (
      <div className="h-[200px] mt-4">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 5, right: 30, left: 10, bottom: 5 }}>
            {showGridLines && <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />}
            <XAxis 
              dataKey="date" 
              tickFormatter={(date) => {
                if (typeof date === 'string') return date;
                return new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
              }}
              tick={{ fontSize: 12 }}
            />
            <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
            <Tooltip content={<CustomTooltip />} />
            <ReferenceLine y={70} stroke="red" strokeDasharray="3 3" />
            <ReferenceLine y={30} stroke="green" strokeDasharray="3 3" />
            <Line type="monotone" dataKey="rsi" stroke="#f43f5e" dot={false} name="RSI" />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  };

  // Render MACD chart
  const renderMACDChart = () => {
    if (!chartData || chartData.length === 0 || !chartData[0].macd) {
      return (
        <div className="flex items-center justify-center h-24 my-4">
          <p className="text-muted-foreground">Enable MACD indicator to view this chart</p>
        </div>
      );
    }

    return (
      <div className="h-[200px] mt-4">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 5, right: 30, left: 10, bottom: 5 }}>
            {showGridLines && <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />}
            <XAxis 
              dataKey="date" 
              tickFormatter={(date) => {
                if (typeof date === 'string') return date;
                return new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
              }}
              tick={{ fontSize: 12 }}
            />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip content={<CustomTooltip />} />
            <Line type="monotone" dataKey="macd" stroke="#6366f1" dot={false} name="MACD" />
            <Line type="monotone" dataKey="macdSignal" stroke="#f43f5e" dot={false} name="Signal" />
            <Bar 
              dataKey="macdHistogram" 
              fill="transparent"
              stroke="#000"
              name="Histogram"
              barSize={3}
              shape={(props: any) => {
                const { x, y, width, height, value } = props;
                const color = value >= 0 ? '#10b981' : '#ef4444';
                const barHeight = Math.abs(height);
                const yPos = value >= 0 ? y : y - height;
                
                return (
                  <rect 
                    x={x} 
                    y={yPos} 
                    width={width} 
                    height={barHeight} 
                    fill={color} 
                    radius={[2, 2, 0, 0]}
                  />
                );
              }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    );
  };

  return (
    <Card className={cn("overflow-hidden", className)}>
      <CardHeader className="pb-4">
        <div className="flex justify-between items-center">
          <div>
            <CardTitle>{title}</CardTitle>
            {description && <CardDescription>{description}</CardDescription>}
          </div>
          <div className="flex space-x-2">
            <Select value={timeframe} onValueChange={handleTimeframeChange}>
              <SelectTrigger className="w-[100px]">
                <SelectValue placeholder="Timeframe" />
              </SelectTrigger>
              <SelectContent>
                {availableTimeframes.map((tf) => (
                  <SelectItem key={tf} value={tf}>{tf}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="icon" title="Indicators">
                  <TrendingUp className="h-4 w-4" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-72">
                <div className="space-y-2">
                  <h4 className="font-medium text-sm">Technical Indicators</h4>
                  <div className="grid grid-cols-1 gap-2 max-h-[300px] overflow-y-auto">
                    {indicators.map((indicator) => (
                      <div 
                        key={indicator.id} 
                        className="flex items-center space-x-2 py-1 border-b border-gray-100 last:border-0"
                      >
                        <Checkbox 
                          id={indicator.id} 
                          checked={indicator.visible}
                          onCheckedChange={() => toggleIndicator(indicator.id)}
                        />
                        <div 
                          className="w-3 h-3 rounded-full" 
                          style={{ backgroundColor: indicator.color }}
                        />
                        <Label htmlFor={indicator.id} className="flex-1 cursor-pointer">
                          {indicator.name}
                        </Label>
                        {indicator.type === 'sma' && (
                          <Badge variant="outline" className="text-xs">
                            {indicator.period}d
                          </Badge>
                        )}
                        {indicator.type === 'ema' && (
                          <Badge variant="outline" className="text-xs">
                            {indicator.period}d
                          </Badge>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between items-center mt-2 pt-2 border-t border-gray-100">
                    <Label htmlFor="show-grid">Show Grid</Label>
                    <Checkbox 
                      id="show-grid" 
                      checked={showGridLines}
                      onCheckedChange={(checked) => setShowGridLines(!!checked)}
                    />
                  </div>
                </div>
              </PopoverContent>
            </Popover>
            
            <Button variant="outline" size="icon" title="Export Data">
              <Download className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="pb-0">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="price">Price</TabsTrigger>
            {indicators.find(i => i.type === 'rsi' && i.visible) && (
              <TabsTrigger value="rsi">RSI</TabsTrigger>
            )}
            {indicators.find(i => i.type === 'macd' && i.visible) && (
              <TabsTrigger value="macd">MACD</TabsTrigger>
            )}
          </TabsList>
          
          <TabsContent value="price" className="mt-0">
            {renderPriceChart()}
          </TabsContent>
          
          <TabsContent value="rsi" className="mt-0">
            {renderRSIChart()}
          </TabsContent>
          
          <TabsContent value="macd" className="mt-0">
            {renderMACDChart()}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
} 