'use client';

import React from 'react';
import { PriceChart, PriceDataPoint } from '@/components/charts/PriceChart';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import DashboardLayout from '@/components/layout/DashboardLayout';

// Generate sample data for the chart
const generateSampleData = (): PriceDataPoint[] => {
  const today = new Date();
  const data: PriceDataPoint[] = [];
  
  // Generate 90 days of sample data
  for (let i = 90; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    
    // Base price with some randomness to simulate real gold price movements
    const basePrice = 1950; // Starting at 1950 per gram
    const randomFactor = Math.sin(i / 10) * 50 + Math.random() * 20 - 10;
    const trendFactor = i > 45 ? (90 - i) * 0.5 : i * -0.3; // Trending up then down
    
    const price = basePrice + randomFactor + trendFactor;
    const volume = 100000 + Math.random() * 50000;
    
    // OHLC data
    const open = price - (Math.random() * 10 - 5);
    const high = Math.max(price, open) + Math.random() * 15;
    const low = Math.min(price, open) - Math.random() * 15;
    const close = price;
    
    data.push({
      date,
      price,
      volume,
      open,
      high,
      low,
      close
    });
  }
  
  return data;
};

const sampleData = generateSampleData();

export default function PriceChartPage() {
  return (
    <DashboardLayout>
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-4">Gold Price Chart</h1>
        <p className="text-muted-foreground mb-8">
          Interactive price chart showing historical gold prices with technical indicators
        </p>
        
        <div className="grid grid-cols-1 gap-6">
          <PriceChart 
            data={sampleData}
            title="Gold Price (TRY/gram)"
            description="Gold price per gram in Turkish Lira"
            currencySymbol="₺"
            showVolume={true}
            defaultTimeframe="3M"
          />
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Current Price</CardTitle>
                <CardDescription>Latest gold price</CardDescription>
              </CardHeader>
              <CardContent className="text-3xl font-bold">
                {sampleData[sampleData.length - 1].price.toLocaleString(undefined, { 
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2
                })} ₺
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>24h Change</CardTitle>
                <CardDescription>Price change in the last 24 hours</CardDescription>
              </CardHeader>
              <CardContent>
                {(() => {
                  const latest = sampleData[sampleData.length - 1].price;
                  const previous = sampleData[sampleData.length - 2].price;
                  const change = latest - previous;
                  const percentChange = (change / previous) * 100;
                  const isPositive = change >= 0;
                  
                  return (
                    <div className={`text-3xl font-bold ${isPositive ? 'text-green-500' : 'text-red-500'}`}>
                      {isPositive ? '+' : ''}{change.toLocaleString(undefined, { 
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                      })} ₺
                      <span className="text-lg ml-2">
                        ({isPositive ? '+' : ''}{percentChange.toFixed(2)}%)
                      </span>
                    </div>
                  );
                })()}
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Trading Volume</CardTitle>
                <CardDescription>24h trading volume</CardDescription>
              </CardHeader>
              <CardContent className="text-3xl font-bold">
                {(sampleData[sampleData.length - 1].volume || 0).toLocaleString()} ₺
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