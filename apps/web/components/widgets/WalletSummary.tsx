'use client';

import React from 'react';
import { WidgetConfig } from '@/lib/dashboard/dashboard-context';
import { CircularProgressbar, buildStyles } from 'react-circular-progressbar';
import 'react-circular-progressbar/dist/styles.css';
import { ArrowUpRight, ArrowDownRight, Wallet } from 'lucide-react';

interface WalletSummaryWidgetProps {
  widget: WidgetConfig;
}

export function WalletSummaryWidget({ widget }: WalletSummaryWidgetProps) {
  // This would typically come from an API
  const walletData = {
    totalBalanceUSD: 12450.75,
    goldBalance: {
      amount: 5.25, // in grams
      valueUSD: 8750.50,
      percentChange24h: 1.8
    },
    cashBalance: {
      amount: 3700.25,
      percentChange24h: -0.5
    }
  };

  const totalBalance = walletData.totalBalanceUSD;
  const goldPercentage = (walletData.goldBalance.valueUSD / totalBalance) * 100;
  const cashPercentage = (walletData.cashBalance.amount / totalBalance) * 100;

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
              {walletData.goldBalance.percentChange24h >= 0 ? (
                <ArrowUpRight className="h-3 w-3 text-green-500" />
              ) : (
                <ArrowDownRight className="h-3 w-3 text-red-500" />
              )}
              <span className={walletData.goldBalance.percentChange24h >= 0 ? 'text-green-500' : 'text-red-500'}>
                {Math.abs(walletData.goldBalance.percentChange24h)}%
              </span>
            </div>
          </div>
          <div className="text-sm font-bold">{walletData.goldBalance.amount.toFixed(2)}g</div>
          <div className="text-xs">${walletData.goldBalance.valueUSD.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        </div>

        <div className="bg-blue-500/10 p-2 rounded-md">
          <div className="flex justify-between items-center">
            <div className="text-xs text-blue-500">Cash</div>
            <div className="flex items-center text-xs">
              {walletData.cashBalance.percentChange24h >= 0 ? (
                <ArrowUpRight className="h-3 w-3 text-green-500" />
              ) : (
                <ArrowDownRight className="h-3 w-3 text-red-500" />
              )}
              <span className={walletData.cashBalance.percentChange24h >= 0 ? 'text-green-500' : 'text-red-500'}>
                {Math.abs(walletData.cashBalance.percentChange24h)}%
              </span>
            </div>
          </div>
          <div className="text-sm font-bold">${walletData.cashBalance.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
          <div className="text-xs">{(walletData.cashBalance.amount / totalBalance * 100).toFixed(0)}% of portfolio</div>
        </div>
      </div>
    </div>
  );
} 