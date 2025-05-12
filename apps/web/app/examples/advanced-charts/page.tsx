'use client';

import React, { useState, useEffect } from 'react';
import { EnhancedPriceChart } from '@/components/charts/EnhancedPriceChart';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { RefreshCw, Info } from 'lucide-react';

// Helper function to generate sample price data
const generateMockPriceData = (days = 180, startPrice = 2000, volatility = 0.015, upTrend = true) => {
  const data = [];
  let price = startPrice;
  let volume = 5000 + Math.random() * 5000;
  
  const now = new Date();
  
  for (let i = days; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    
    // Add some randomness to the price
    const change = (Math.random() - (upTrend ? 0.45 : 0.55)) * volatility;
    price = price * (1 + change);
    
    // Generate some minor trends
    if (i % 22 === 0) {
      upTrend = !upTrend;
    }
    
    // Add some randomness to the volume
    volume = Math.max(1000, volume * (1 + (Math.random() - 0.5) * 0.3));
    
    // Calculate OHLC data based on the daily price
    const open = price;
    const high = price * (1 + Math.random() * 0.01);
    const low = price * (1 - Math.random() * 0.01);
    const close = price;
    
    data.push({
      date,
      price: close,
      open,
      high,
      low,
      close,
      volume: Math.round(volume),
    });
  }
  
  return data;
};

export default function AdvancedChartsPage() {
  const [loading, setLoading] = useState(true);
  const [goldData, setGoldData] = useState([]);
  const [silverData, setSilverData] = useState([]);
  const [cryptoData, setCryptoData] = useState([]);
  
  useEffect(() => {
    // Simulate loading data
    setLoading(true);
    
    // Generate mock data for different assets
    const gold = generateMockPriceData(180, 2240, 0.01, true);
    const silver = generateMockPriceData(180, 28, 0.02, false);
    const crypto = generateMockPriceData(180, 42000, 0.03, true);
    
    setGoldData(gold);
    setSilverData(silver);
    setCryptoData(crypto);
    
    setLoading(false);
  }, []);
  
  const handleRefreshData = () => {
    setLoading(true);
    
    setTimeout(() => {
      // Generate new mock data
      const gold = generateMockPriceData(180, 2240, 0.01, Math.random() > 0.5);
      const silver = generateMockPriceData(180, 28, 0.02, Math.random() > 0.5);
      const crypto = generateMockPriceData(180, 42000, 0.03, Math.random() > 0.5);
      
      setGoldData(gold);
      setSilverData(silver);
      setCryptoData(crypto);
      
      setLoading(false);
    }, 1000);
  };

  return (
    <div className="container py-8">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">Advanced Chart Components</h1>
          <p className="text-muted-foreground">
            Interactive technical analysis charts with multiple indicators
          </p>
        </div>
        <Button onClick={handleRefreshData} disabled={loading}>
          {loading ? (
            <>
              <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
              Loading...
            </>
          ) : (
            <>
              <RefreshCw className="mr-2 h-4 w-4" />
              Refresh Data
            </>
          )}
        </Button>
      </div>
      
      <Tabs defaultValue="gold">
        <TabsList className="mb-8">
          <TabsTrigger value="gold">Gold Price</TabsTrigger>
          <TabsTrigger value="silver">Silver Price</TabsTrigger>
          <TabsTrigger value="crypto">Bitcoin Price</TabsTrigger>
        </TabsList>
        
        <TabsContent value="gold">
          <EnhancedPriceChart 
            data={goldData}
            title="Gold Price Chart"
            description="XAU/USD with technical indicators"
            currencySymbol="$"
            loading={loading}
            showVolume={true}
          />
          
          <Card className="mt-8">
            <CardHeader>
              <CardTitle>Chart Usage Instructions</CardTitle>
              <CardDescription>How to use the advanced chart features</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-start space-x-2">
                  <Info className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-medium">Technical Indicators</h3>
                    <p className="text-sm text-muted-foreground">
                      Click the chart icon in the top right to enable various technical indicators like Moving Averages,
                      RSI, MACD, Bollinger Bands, and more.
                    </p>
                  </div>
                </div>
                
                <div className="flex items-start space-x-2">
                  <Info className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-medium">Additional Charts</h3>
                    <p className="text-sm text-muted-foreground">
                      When you enable RSI or MACD indicators, additional tabs will appear allowing you to view
                      dedicated charts for these indicators.
                    </p>
                  </div>
                </div>
                
                <div className="flex items-start space-x-2">
                  <Info className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-medium">Timeframes</h3>
                    <p className="text-sm text-muted-foreground">
                      Select different timeframes from the dropdown to view data over various periods.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="silver">
          <EnhancedPriceChart 
            data={silverData}
            title="Silver Price Chart"
            description="XAG/USD with technical indicators"
            currencySymbol="$"
            loading={loading}
            showVolume={true}
            defaultTimeframe="3M"
          />
        </TabsContent>
        
        <TabsContent value="crypto">
          <EnhancedPriceChart 
            data={cryptoData}
            title="Bitcoin Price Chart"
            description="BTC/USD with technical indicators"
            currencySymbol="$"
            loading={loading}
            showVolume={true}
            defaultTimeframe="1M"
          />
        </TabsContent>
      </Tabs>
    </div>
  );
} 