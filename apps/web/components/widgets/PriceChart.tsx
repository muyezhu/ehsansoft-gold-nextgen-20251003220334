'use client';

'use client';

import React, { useState, useEffect, useCallback, memo } from 'react';
// import { Card, CardContent } from '@/components/ui/card'; // Not used directly, part of layout
// import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'; // Not used
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { WidgetConfig } from '@/lib/dashboard/dashboard-context';
import { DynamicLineChart } from '@/lib/dynamic-components';
import { useApiClient, type HistoricalPricePoint } from '@/hooks/useApiClient'; // Updated import
import { Loader2 } from 'lucide-react'; // For loading state

interface PriceChartWidgetProps {
  widget: WidgetConfig;
}

// Helper to format date string from API if necessary, or ensure your API returns formatted strings.
// For this example, assuming API returns strings that are directly usable by the chart or a simple transformation.
const formatDateForChart = (isoDateString: string): string => {
  const dateObj = new Date(isoDateString);
  return dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

export const PriceChartWidget = memo(function PriceChartWidget({ widget }: PriceChartWidgetProps) {
  const { getHistoricalGoldPrices, isAuthenticated, isLoadingSession } = useApiClient();
  const [timeframe, setTimeframe] = useState<string>(widget.settings?.period || '1w');
  const [chartData, setChartData] = useState<HistoricalPricePoint[]>([]);
  const [currentPriceDisplay, setCurrentPriceDisplay] = useState<string>('0.00');
  const [priceChange, setPriceChange] = useState<{ value: string; percentage: string; positive: boolean } | null>(null);
  const [isLoadingChart, setIsLoadingChart] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  
  const symbol = widget.settings?.symbol || 'Gold (XAU/IRT)'; // Default to XAU/IRT
  const currencySymbol = symbol.includes('USD') ? '$' : ' تومان'; // Basic currency symbol detection

  constfetchChartData = useCallback(async () => {
    if (!isAuthenticated && !isLoadingSession) {
        // Handle not authenticated state if prices are not public
        // For now, let's assume price fetching can proceed or is handled by authenticatedFetch
    }
    if (!getHistoricalGoldPrices) return; // Hook not ready

    setIsLoadingChart(true);
    setError(null);
    try {
      const data = await getHistoricalGoldPrices(timeframe);
      if (data && data.length > 0) {
        // Format date for display if HistoricalPricePoint.date is full ISO string
        const formattedData = data.map(point => ({
          ...point,
          date: formatDateForChart(point.date),
        }));
        setChartData(formattedData);

        const currentPrice = data[data.length - 1].value;
        setCurrentPriceDisplay(currentPrice.toFixed(2));

        if (data.length > 1) {
          const startPrice = data[0].value;
          const changeValue = currentPrice - startPrice;
          const changePercentage = (startPrice === 0) ? 0 : (changeValue / startPrice) * 100;
          setPriceChange({
            value: changeValue.toFixed(2),
            percentage: changePercentage.toFixed(2),
            positive: changeValue >= 0,
          });
        } else {
          setPriceChange(null);
        }
      } else {
        setChartData([]);
        setCurrentPriceDisplay('N/A');
        setPriceChange(null);
        if(!data) setError("Failed to fetch price data.");
      }
    } catch (err: any) {
      console.error("Error fetching chart data:", err);
      setError(err.message || "An error occurred while fetching data.");
      setChartData([]);
      setCurrentPriceDisplay('N/A');
      setPriceChange(null);
    } finally {
      setIsLoadingChart(false);
    }
  }, [timeframe, getHistoricalGoldPrices, isAuthenticated, isLoadingSession]);

  useEffect(() => {
    fetchChartData();
  }, [fetchChartData]);


  if (isLoadingSession) {
    return <div className="flex justify-center items-center h-full"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center">
        <h3 className="text-sm font-medium">{symbol}</h3>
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
        {isLoadingChart ? (
          <div className="flex justify-center items-center h-full">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : error ? (
          <div className="flex justify-center items-center h-full text-red-500 text-sm">
            Error: {error}
          </div>
        ) : chartData.length > 0 ? (
          <DynamicLineChart
            data={chartData}
            height={200}
            width="100%"
            lineColor="#f59e0b" // Amber color
            fillColor="rgba(245, 158, 11, 0.1)"
            tooltipFormatter={(value) => `${currencySymbol}${value.toFixed(2)}`}
          />
        ) : (
          <div className="flex justify-center items-center h-full text-muted-foreground text-sm">
            No data available for this timeframe.
          </div>
        )}
      </div>
      
      <div className="flex justify-between items-center pt-2 border-t border-border">
        <div>
          <div className="text-xs text-muted-foreground">Current</div>
          <div className="text-md font-bold">
            {isLoadingChart ? <Loader2 className="h-4 w-4 animate-spin" /> : `${currencySymbol}${currentPriceDisplay}`}
          </div>
        </div>
        <div>
          <div className="text-xs text-muted-foreground">Change</div>
          {isLoadingChart ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : priceChange ? (
            <div className={`text-md font-bold ${priceChange.positive ? 'text-green-500' : 'text-red-500'}`}>
              {priceChange.positive ? '+' : ''}{priceChange.value} ({priceChange.percentage}%)
            </div>
          ) : (
            <div className="text-md font-bold">-</div>
          )}
        </div>
      </div>
    </div>
  );
});
