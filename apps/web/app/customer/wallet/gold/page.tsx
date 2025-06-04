"use client";

import React, { useState, memo, useEffect } from 'react';
import { 
  ArrowUp, ArrowDown, Wallet, Package, BarChart3, TrendingUp
} from "lucide-react";
import { useAuth0 } from "@auth0/auth0-react";
import dynamic from 'next/dynamic';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from '@/lib/dynamic-recharts';
const TransactionHistory = dynamic(() => import('@/components/wallet/TransactionHistory').then(m => m.TransactionHistory), { ssr: false });
import { useWalletBalance } from "@/hooks/useWallet";
import { formatMoney, formatWeight } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
const LivePriceUpdate = dynamic(() => import('./LivePriceUpdate'), { ssr: false });
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import Link from "next/link";

// Define proper types for our data
export interface PriceData {
  date: string;
  price: number;
}


// Memoized custom tooltip for the price chart
const CustomTooltip = memo(({ active, payload, label }: {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: string;
}) => {
  if (active && payload && payload.length > 0 && payload[0] && payload[0].value !== undefined) {
    return (
      <div className="bg-white p-3 border border-gray-200 rounded-md shadow-sm">
        <p className="text-sm font-medium">{label}</p>
        <p className="text-sm text-primary">
          {formatMoney(payload[0].value)} <span className="text-gray-500">تومان</span>
        </p>
      </div>
    );
  }
  return null;
});

// Memoized Balance Section component
const BalanceSection = memo(({ isLoading, error, goldBalance, goldValue }: { 
  isLoading: boolean, 
  error: Error | null, 
  goldBalance: number | null,
  goldValue: number | null
}) => {
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>
            <Skeleton className="h-6 w-32" />
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <div className="grid grid-cols-2 gap-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }
  
  if (error) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>{error.message}</AlertDescription>
      </Alert>
    );
  }
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>Gold Balance</CardTitle>
        <CardDescription>Your current gold holdings</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="border rounded-lg p-4">
              <div className="text-sm text-muted-foreground">Gold Weight</div>
              <div className="text-2xl font-bold">{formatWeight(goldBalance || 0)}</div>
            </div>
            <div className="border rounded-lg p-4">
              <div className="text-sm text-muted-foreground">Estimated Value</div>
              <div className="text-2xl font-bold text-primary">
                {formatMoney(goldValue || 0)}
              </div>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <Button asChild className="w-full">
              <Link href="/customer/trading">Trade Gold</Link>
            </Button>
            <Button asChild variant="outline" className="w-full">
              <Link href="/customer/automatic-buysell">Auto Trading</Link>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
});

// Chart Section component
const ChartSection = memo(({
  timeFrame,
  setTimeFrame,
  timeFrameData,
  loading,
  error,
}: {
  timeFrame: "1d" | "1w" | "1m" | "3m" | "6m" | "1y",
  setTimeFrame: (timeframe: "1d" | "1w" | "1m" | "3m" | "6m" | "1y") => void,
  timeFrameData: PriceData[],
  loading: boolean,
  error: string | null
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
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <Skeleton className="h-8 w-8 rounded-full animate-spin" />
          </div>
        ) : error ? (
          <div className="flex items-center justify-center h-full text-sm text-red-500">
            {error}
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={timeFrameData} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis domain={['auto', 'auto']} />
              <Tooltip content={<CustomTooltip />} />
              <Line
                type="monotone"
                dataKey="price"
                stroke="#10b981"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </CardContent>
  </Card>
));

export default function GoldWalletPage() {
  const { isLoading: isAuthLoading, isAuthenticated, loginWithRedirect } = useAuth0();
  const { data: walletData, isLoading: isWalletLoading, error: walletError } = useWalletBalance();
  
  const [timeFrame, setTimeFrame] = useState<"1d" | "1w" | "1m" | "3m" | "6m" | "1y">("1m");
  const [timeFrameData, setTimeFrameData] = useState<PriceData[]>([]);
  const [historyLoading, setHistoryLoading] = useState<boolean>(true);
  const [historyError, setHistoryError] = useState<string | null>(null);

  useEffect(() => {
    const periodMap: Record<string, string> = {
      "1d": "day",
      "1w": "week",
      "1m": "month",
      "3m": "month",
      "6m": "year",
      "1y": "year",
    };

    async function fetchHistory() {
      setHistoryLoading(true);
      setHistoryError(null);
      try {
        const period = periodMap[timeFrame] || "month";
        const res = await fetch(`/api/market/gold-price?period=${period}`);
        if (!res.ok) {
          throw new Error(`Failed to fetch price history: ${res.status}`);
        }
        const result = await res.json();
        const data = result.data || [];
        const formatted = data.map((item: any) => {
          const d = new Date(item.timestamp);
          let formattedDate: string;
          if (timeFrame === "1d") {
            formattedDate = new Intl.DateTimeFormat("fa-IR", { hour: "2-digit", minute: "2-digit" }).format(d);
          } else if (timeFrame === "1w") {
            formattedDate = new Intl.DateTimeFormat("fa-IR", { weekday: "short" }).format(d);
          } else {
            formattedDate = new Intl.DateTimeFormat("fa-IR", { year: "numeric", month: "short", day: "numeric" }).format(d);
          }
          return { date: formattedDate, price: item.price } as PriceData;
        });
        setTimeFrameData(formatted);
      } catch (err) {
        console.error("Error loading price history:", err);
        setHistoryError(err instanceof Error ? err.message : "Error fetching data");
      } finally {
        setHistoryLoading(false);
      }
    }

    fetchHistory();
  }, [timeFrame]);

  // Get the current gold price from the live price update (would be better passed as prop)
  const currentGoldPrice = 4200000; // Placeholder - will be fetched from API or state

  // Calculate the estimated value of gold holdings
  const goldValue = walletData?.goldBalance ? walletData.goldBalance * currentGoldPrice : null;
  
  // Loading state
  if (isAuthLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="space-y-6">
          <Skeleton className="h-12 w-64" />
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }
  
  // Not authenticated state
  if (!isAuthenticated) {
    return (
      <div className="container mx-auto p-6">
        <Card className="p-6 text-center">
          <CardHeader>
            <CardTitle>Authentication Required</CardTitle>
            <CardDescription>
              Please log in to view your gold wallet
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => loginWithRedirect()}>
              Log In
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Gold Wallet</h1>
        <p className="text-muted-foreground">Manage your gold assets</p>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Live price update */}
        <div className="lg:col-span-1">
          <LivePriceUpdate />
        </div>
        
        {/* Wallet balance */}
        <div className="lg:col-span-2">
          <BalanceSection 
            isLoading={isWalletLoading} 
            error={walletError} 
            goldBalance={walletData?.goldBalance || null}
            goldValue={goldValue}
          />
        </div>
      </div>
      
      <div className="mt-8 grid grid-cols-1 gap-6">
        {/* Gold price chart */}
        <ChartSection
          timeFrame={timeFrame}
          setTimeFrame={setTimeFrame}
          timeFrameData={timeFrameData}
          loading={historyLoading}
          error={historyError}
        />
        
        {/* Transaction history */}
        <Card>
          <CardHeader>
            <CardTitle>Transaction History</CardTitle>
            <CardDescription>Your recent gold transactions</CardDescription>
          </CardHeader>
          <CardContent>
            <TransactionHistory pageSize={5} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
