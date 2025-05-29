'use client';

import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { PriceService, PricePoint } from '@/lib/services/price';
import { Skeleton } from '@/components/ui/skeleton';

// Dynamically import the heavy PriceChart component
const PriceChart = dynamic(
  () => import('@/components/charts/PriceChart').then(mod => mod.PriceChart),
  { 
    ssr: false,
    loading: () => (
      <div className="w-full h-[500px] rounded-md border p-4">
        <Skeleton className="w-full h-6 mb-4" />
        <div className="flex justify-between items-center mb-8">
          <Skeleton className="w-24 h-8" />
          <Skeleton className="w-32 h-8" />
        </div>
        <Skeleton className="w-full h-[400px]" />
      </div>
    )
  }
);

export default function PriceChartPage() {
  const [priceData, setPriceData] = useState<PricePoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeframe, setTimeframe] = useState('3M'); // Default timeframe

  // Fetch price data from the API
  useEffect(() => {
    const fetchPriceData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Determine time interval based on timeframe
        let interval: '1m' | '5m' | '15m' | '1h' | '4h' | '1d' | '1w' = '1d';
        let startTime: number | undefined;
        
        const now = Math.floor(Date.now() / 1000);
        
        switch(timeframe) {
          case '1D':
            interval = '5m';
            startTime = now - 24 * 60 * 60;
            break;
          case '1W':
            interval = '1h';
            startTime = now - 7 * 24 * 60 * 60;
            break;
          case '1M':
            interval = '4h';
            startTime = now - 30 * 24 * 60 * 60;
            break;
          case '3M':
          default:
            interval = '1d';
            startTime = now - 90 * 24 * 60 * 60;
            break;
        }
        
        // Fetch the data
        const historyData = await PriceService.getPriceHistory(interval, startTime);
        setPriceData(historyData.data);
        
      } catch (err) {
        console.error('Error fetching price data:', err);
        setError('Failed to load price data. Please try again later.');
      } finally {
        setLoading(false);
      }
    };
    
    fetchPriceData();
  }, [timeframe]);
  
  // Calculate current price and 24h change
  const currentPrice = priceData && priceData.length > 0 
    ? priceData[priceData.length - 1].price 
    : 0;
    
  const previousDayPrice = priceData && priceData.length > 1 
    ? priceData[priceData.length - 2].price 
    : 0;
    
  const priceChange = currentPrice - previousDayPrice;
  const percentChange = previousDayPrice ? (priceChange / previousDayPrice) * 100 : 0;
  const volume = priceData && priceData.length > 0 
    ? priceData[priceData.length - 1].volume || 0 
    : 0;

  return (
    <DashboardLayout>
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-4">Gold Price Chart</h1>
        <p className="text-muted-foreground mb-8">
          Interactive price chart showing historical gold prices with technical indicators
        </p>
        
        <div className="grid grid-cols-1 gap-6">
          {loading ? (
            <Card>
              <Skeleton className="h-[500px] w-full" />
            </Card>
          ) : error ? (
            <Card className="p-4 border-destructive">
              <p className="text-destructive">{error}</p>
            </Card>
          ) : (
            <PriceChart 
              height={500}
              symbol="XAU"
              currency="TRY"
              initialPrice={currentPrice}
            />
          )}
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Current Price</CardTitle>
                <CardDescription>Latest gold price</CardDescription>
              </CardHeader>
              <CardContent className="text-3xl font-bold">
                {loading ? (
                  <Skeleton className="h-8 w-32" />
                ) : (
                  `${currentPrice.toLocaleString(undefined, { 
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                  })} ₺`
                )}
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>24h Change</CardTitle>
                <CardDescription>Price change in the last 24 hours</CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <Skeleton className="h-8 w-32" />
                ) : (
                  <div className={`text-3xl font-bold ${priceChange >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                    {priceChange >= 0 ? '+' : ''}{priceChange.toLocaleString(undefined, { 
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2
                    })} ₺
                    <span className="text-lg ml-2">
                      ({priceChange >= 0 ? '+' : ''}{percentChange.toFixed(2)}%)
                    </span>
                  </div>
                )}
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Trading Volume</CardTitle>
                <CardDescription>24h trading volume</CardDescription>
              </CardHeader>
              <CardContent className="text-3xl font-bold">
                {loading ? (
                  <Skeleton className="h-8 w-32" />
                ) : (
                  `${volume.toLocaleString()} ₺`
                )}
              </CardContent>
            </Card>
          </div>
          
          <div className="mt-4 p-4 bg-yellow-50 dark:bg-yellow-950 border border-yellow-200 dark:border-yellow-800 rounded-md">
            <h3 className="font-semibold mb-2">Chart Features:</h3>
            <ul className="list-disc pl-5 space-y-1">
              <li>Switch between different timeframes (1D, 1W, 1M, etc.)</li>
              <li>Add technical indicators like moving averages</li>
              <li>Zoom and pan to explore specific time periods</li>
              <li>View detailed data with interactive tooltips</li>
              <li>Export chart data to CSV</li>
            </ul>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
} 