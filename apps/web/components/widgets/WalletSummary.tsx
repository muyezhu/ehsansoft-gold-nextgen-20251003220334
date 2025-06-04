'use client';

import React, { memo } from 'react';
import { WidgetConfig } from '@/lib/dashboard/dashboard-context';
import { CircularProgressbar, buildStyles } from 'react-circular-progressbar';
import 'react-circular-progressbar/dist/styles.css';
import { ArrowUpRight, ArrowDownRight, Wallet, Loader2 } from 'lucide-react';
import { useWalletBalance } from '@/hooks/useWallet';

interface WalletSummaryWidgetProps {
  widget: WidgetConfig;
}

export const WalletSummaryWidget = memo(function WalletSummaryWidget({ widget }: WalletSummaryWidgetProps) {
  const { data: walletBalance, isLoading, error } = useWalletBalance();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full min-h-[200px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error || !walletBalance) {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[200px] p-4 text-center">
        <p className="text-sm text-muted-foreground">Unable to load wallet data</p>
        <p className="text-xs text-muted-foreground mt-1">Please try again later</p>
      </div>
    );
  }

  // Calculate values based on real data
  const goldValueInFiat = walletBalance.goldBalance * walletBalance.currentGoldPrice;
  const totalBalance = goldValueInFiat + walletBalance.fiatBalance;
  const goldPercentage = totalBalance > 0 ? (goldValueInFiat / totalBalance) * 100 : 0;
  const cashPercentage = totalBalance > 0 ? (walletBalance.fiatBalance / totalBalance) * 100 : 0;

  // For the 24h change, we'd typically need historical data
  // Using static values for now, but this should be replaced with real historical data
  const goldPercentChange24h = 1.2;
  const cashPercentChange24h = -0.3;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Wallet className="h-4 w-4" />
        <h3 className="text-sm font-medium">Wallet Summary</h3>
      </div>

      <div className="flex justify-between items-center">
        <div>
          <div className="text-xs text-muted-foreground">Total Balance</div>
          <div className="text-xl font-bold">${totalBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        </div>
        
        <div className="h-14 w-14">
          <CircularProgressbar
            value={goldPercentage}
            styles={buildStyles({
              rotation: 0.25,
              strokeLinecap: 'butt',
              pathColor: '#f59e0b',
              trailColor: '#3b82f6',
              backgroundColor: '#3e98c7',
            })}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 pt-2">
        <div className="bg-amber-500/10 p-2 rounded-md">
          <div className="flex justify-between items-center">
            <div className="text-xs text-amber-500">Gold</div>
            <div className="flex items-center text-xs">
              {goldPercentChange24h >= 0 ? (
                <ArrowUpRight className="h-3 w-3 text-green-500" />
              ) : (
                <ArrowDownRight className="h-3 w-3 text-red-500" />
              )}
              <span className={goldPercentChange24h >= 0 ? 'text-green-500' : 'text-red-500'}>
                {Math.abs(goldPercentChange24h)}%
              </span>
            </div>
          </div>
          <div className="text-sm font-bold">{walletBalance.goldBalance.toFixed(4)}g</div>
          <div className="text-xs">${goldValueInFiat.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        </div>

        <div className="bg-blue-500/10 p-2 rounded-md">
          <div className="flex justify-between items-center">
            <div className="text-xs text-blue-500">Cash</div>
            <div className="flex items-center text-xs">
              {cashPercentChange24h >= 0 ? (
                <ArrowUpRight className="h-3 w-3 text-green-500" />
              ) : (
                <ArrowDownRight className="h-3 w-3 text-red-500" />
              )}
              <span className={cashPercentChange24h >= 0 ? 'text-green-500' : 'text-red-500'}>
                {Math.abs(cashPercentChange24h)}%
              </span>
            </div>
          </div>
          <div className="text-sm font-bold">${walletBalance.fiatBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
          <div className="text-xs">{cashPercentage.toFixed(0)}% of portfolio</div>
        </div>
      </div>
    </div>
  );
});
