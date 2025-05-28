import React, { ReactNode } from "react";
import { formatNumber } from "@/lib/utils";

interface BalanceCardProps {
  title: string;
  balance: number;
  currency: string;
  valueInUSD?: number;
  currencyIcon?: ReactNode;
  priceChange?: number;
  actionButtons?: ReactNode;
}

/**
 * A reusable card component for displaying wallet balances
 */
export function BalanceCard({
  title,
  balance,
  currency,
  valueInUSD,
  currencyIcon,
  priceChange,
  actionButtons
}: BalanceCardProps) {
  return (
    <div className="shadow-[0px_2px_12px_0px_#00000014] border-[3px] border-white rounded-2xl p-3 sm:p-4 md:p-6 bg-white/45 mb-4 sm:mb-6 md:mb-8">
      <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-5 md:p-6 mb-4 md:mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-3 md:mb-4">
          <h2 className="font-bold text-dark-500 text-base sm:text-lg mb-2 sm:mb-0">{title}</h2>
          {priceChange !== undefined && (
            <div className={`text-sm font-medium flex items-center ${priceChange >= 0 ? 'text-success' : 'text-red-500'}`}>
              {priceChange >= 0 ? '▲' : '▼'} {Math.abs(priceChange).toFixed(2)}%
            </div>
          )}
        </div>
        
        <div className="flex flex-col">
          <div className="flex items-center mb-2">
            {currencyIcon && <div className="ml-2">{currencyIcon}</div>}
            <div className="text-xl sm:text-2xl md:text-3xl font-bold">
              {formatNumber(balance)} {currency}
            </div>
          </div>
          
          {valueInUSD !== undefined && (
            <div className="text-gray-500 text-sm sm:text-base mt-1">
              ≈ {formatNumber(valueInUSD)} دلار
            </div>
          )}
        </div>
      </div>
      
      {actionButtons && (
        <div className="mt-3 sm:mt-4">
          {actionButtons}
        </div>
      )}
    </div>
  );
} 