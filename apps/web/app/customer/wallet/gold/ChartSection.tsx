'use client';

import React, { memo } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

// Define proper types for our data
export interface PriceData {
  date: string;
  price: number;
}

// Props for the ChartSection component
export interface ChartSectionProps {
  timeFrame: "1d" | "1w" | "1m" | "3m" | "6m" | "1y";
  setTimeFrame: (timeframe: "1d" | "1w" | "1m" | "3m" | "6m" | "1y") => void;
  timeFrameData: PriceData[];
}

// Chart Section component - simplified version without direct recharts usage
const ChartSection: React.FC<ChartSectionProps> = ({ 
  timeFrame, 
  setTimeFrame, 
  timeFrameData 
}) => (
  <Card>
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <div>
        <CardTitle>Gold Price Chart</CardTitle>
        <CardDescription>Historical gold prices</CardDescription>
      </div>
      <div className="flex space-x-2">
        <Button 
          variant={timeFrame === "1d" ? "default" : "outline"}
          size="sm"
          onClick={() => setTimeFrame("1d")}
        >
          1D
        </Button>
        <Button 
          variant={timeFrame === "1w" ? "default" : "outline"}
          size="sm"
          onClick={() => setTimeFrame("1w")}
        >
          1W
        </Button>
        <Button 
          variant={timeFrame === "1m" ? "default" : "outline"}
          size="sm"
          onClick={() => setTimeFrame("1m")}
        >
          1M
        </Button>
        <Button 
          variant={timeFrame === "3m" ? "default" : "outline"}
          size="sm"
          onClick={() => setTimeFrame("3m")}
        >
          3M
        </Button>
        <Button 
          variant={timeFrame === "6m" ? "default" : "outline"}
          size="sm"
          onClick={() => setTimeFrame("6m")}
        >
          6M
        </Button>
        <Button 
          variant={timeFrame === "1y" ? "default" : "outline"}
          size="sm"
          onClick={() => setTimeFrame("1y")}
        >
          1Y
        </Button>
      </div>
    </CardHeader>
    <CardContent>
      <div className="h-[300px]">
        {/* This is a placeholder - the actual chart will be rendered by the parent */}
        <div className="h-full flex items-center justify-center">
          <p>Chart data contains {timeFrameData.length} data points</p>
        </div>
      </div>
    </CardContent>
  </Card>
);

export default ChartSection; 