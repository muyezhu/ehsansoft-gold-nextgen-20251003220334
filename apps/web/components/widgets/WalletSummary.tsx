'use client';

import React, { useEffect, useState } from 'react';
import useSWR from 'swr';
import { Wallet, CreditCard, TrendingUp, TrendingDown, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { WidgetConfig } from '@/lib/dashboard/dashboard-context';

interface WalletSummaryWidgetProps {
  widget: WidgetConfig;
}

interface WalletBalances {
  gold: {
    amount: number;
    value: number;
    change24h: number;
  };
  fiat: {
    amount: number;
    currency: string;
    change24h: number;
  };
  totalValue: number;
  change24h: number;
  lastUpdated: string;
}

export function WalletSummaryWidget({ widget }: WalletSummaryWidgetProps) {
  // State to track previous balances for change detection
  const [prevBalances, setPrevBalances] = useState<WalletBalances | null>(null);
  // State for highlighting changes
  const [highlightGold, setHighlightGold] = useState<'none' | 'increase' | 'decrease'>('none');
  const [highlightFiat, setHighlightFiat] = useState<'none' | 'increase' | 'decrease'>('none');
  
  // Widget settings
  const refreshInterval = widget.settings?.refreshInterval || 10000; // 10 seconds default
  const showGoldValue = widget.settings?.showGoldValue !== false;
  const showTotalValue = widget.settings?.showTotalValue !== false;
  const showChanges = widget.settings?.showChanges !== false;
  
  // Fetch wallet data using SWR
  const { data, error, isLoading, mutate } = useSWR<WalletBalances>(
    '/api/wallet/balances',
    async (url) => {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error('Failed to fetch wallet balances');
      }
      return response.json();
    },
    { 
      refreshInterval, 
      revalidateOnFocus: true,
      dedupingInterval: 2000, // Dedupe requests within 2 seconds
    }
  );
  
  // Detect changes and trigger highlights
  useEffect(() => {
    if (data && prevBalances) {
      // Check for gold balance changes
      if (data.gold.amount !== prevBalances.gold.amount) {
        setHighlightGold(data.gold.amount > prevBalances.gold.amount ? 'increase' : 'decrease');
      }
      
      // Check for fiat balance changes
      if (data.fiat.amount !== prevBalances.fiat.amount) {
        setHighlightFiat(data.fiat.amount > prevBalances.fiat.amount ? 'increase' : 'decrease');
      }
    }
    
    // Update previous balances for next comparison
    if (data) {
      setPrevBalances(data);
    }
  }, [data]);
  
  // Reset highlights after animation (0.8s is the animation duration)
  useEffect(() => {
    if (highlightGold !== 'none') {
      const timer = setTimeout(() => setHighlightGold('none'), 800);
      return () => clearTimeout(timer);
    }
  }, [highlightGold]);
  
  useEffect(() => {
    if (highlightFiat !== 'none') {
      const timer = setTimeout(() => setHighlightFiat('none'), 800);
      return () => clearTimeout(timer);
    }
  }, [highlightFiat]);
  
  // Format gold weight (with 6 decimal places for precision)
  const formatGoldWeight = (amount: number) => {
    return `${amount.toFixed(6)} گرم`;
  };
  
  // Format monetary values (in Tomans with thousand separators)
  const formatCurrency = (amount: number) => {
    return `${amount.toLocaleString()} تومان`;
  };
  
  // Format percentage changes
  const formatChange = (change: number) => {
    const isPositive = change >= 0;
    return (
      <div className={`flex items-center ${isPositive ? 'text-green-500' : 'text-red-500'}`}>
        {isPositive ? 
          <TrendingUp className="w-3 h-3 mr-1" /> : 
          <TrendingDown className="w-3 h-3 mr-1" />
        }
        {isPositive ? '+' : ''}{change.toFixed(2)}%
      </div>
    );
  };
  
  // Handle manual refresh
  const handleRefresh = () => {
    mutate();
  };
  
  // Error state
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-4 space-y-3">
        <p className="text-sm text-muted-foreground">خطا در دریافت اطلاعات کیف پول</p>
        <Button size="sm" onClick={handleRefresh}>تلاش مجدد</Button>
      </div>
    );
  }
  
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-sm font-medium">
          {widget.settings?.title || "خلاصه کیف پول"}
        </h3>
        
        <Button 
          variant="ghost" 
          size="icon" 
          className="h-6 w-6" 
          onClick={handleRefresh}
          disabled={isLoading}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
        </Button>
      </div>
      
      {isLoading && !data ? (
        // Loading skeleton
        <div className="space-y-4">
          <div className="bg-muted/60 p-3 rounded-lg space-y-2">
            <div className="flex justify-between items-center">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-4 w-4 rounded-full" />
            </div>
            <Skeleton className="h-7 w-28" />
            <Skeleton className="h-4 w-40" />
          </div>
          
          <div className="bg-muted/60 p-3 rounded-lg space-y-2">
            <div className="flex justify-between items-center">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-4 w-4 rounded-full" />
            </div>
            <Skeleton className="h-7 w-28" />
            <Skeleton className="h-4 w-40" />
          </div>
          
          {showTotalValue && (
            <div className="pt-3 border-t border-border">
              <Skeleton className="h-5 w-44" />
            </div>
          )}
        </div>
      ) : (
        // Loaded content
        <div className="space-y-4">
          {/* Gold Balance */}
          <div 
            className={`bg-muted/60 p-4 rounded-lg transition-colors duration-800 ${
              highlightGold === 'increase' ? 'bg-green-100 dark:bg-green-950/40' :
              highlightGold === 'decrease' ? 'bg-red-100 dark:bg-red-950/40' : ''
            }`}
          >
            <div className="flex justify-between">
              <div className="text-sm text-muted-foreground flex items-center gap-1.5">
                <Wallet className="h-4 w-4" />
                موجودی طلا
              </div>
              {showChanges && data?.gold.change24h !== undefined && (
                <div className="text-xs">
                  {formatChange(data.gold.change24h)}
                </div>
              )}
            </div>
            
            <div className="mt-1 text-2xl font-bold">
              {formatGoldWeight(data?.gold.amount || 0)}
            </div>
            
            {showGoldValue && (
              <div className="mt-1 text-sm text-muted-foreground">
                معادل {formatCurrency(data?.gold.value || 0)}
              </div>
            )}
          </div>
          
          {/* Fiat Balance */}
          <div 
            className={`bg-muted/60 p-4 rounded-lg transition-colors duration-800 ${
              highlightFiat === 'increase' ? 'bg-green-100 dark:bg-green-950/40' :
              highlightFiat === 'decrease' ? 'bg-red-100 dark:bg-red-950/40' : ''
            }`}
          >
            <div className="flex justify-between">
              <div className="text-sm text-muted-foreground flex items-center gap-1.5">
                <CreditCard className="h-4 w-4" />
                موجودی نقدی
              </div>
              {showChanges && data?.fiat.change24h !== undefined && (
                <div className="text-xs">
                  {formatChange(data.fiat.change24h)}
                </div>
              )}
            </div>
            
            <div className="mt-1 text-2xl font-bold">
              {formatCurrency(data?.fiat.amount || 0)}
            </div>
          </div>
          
          {/* Total portfolio value */}
          {showTotalValue && (
            <div className="pt-3 border-t border-border flex justify-between items-center">
              <div className="text-sm font-medium">
                ارزش کل دارایی
              </div>
              <div className="font-bold">
                {formatCurrency(data?.totalValue || 0)}
                {showChanges && data?.change24h !== undefined && (
                  <span className="text-xs font-normal mr-2">
                    {formatChange(data.change24h)}
                  </span>
                )}
              </div>
            </div>
          )}
          
          {/* Last updated time */}
          {data?.lastUpdated && (
            <div className="text-xs text-muted-foreground text-center">
              آخرین بروزرسانی: {new Date(data.lastUpdated).toLocaleTimeString('fa-IR')}
            </div>
          )}
        </div>
      )}
    </div>
  );
} 