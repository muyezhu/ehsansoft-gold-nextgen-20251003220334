"use client";

import React, { useState, useEffect } from 'react';
import { useSupabase } from "../../../hooks/useSupabase";
import { ArrowUp, ArrowDown, TrendingUp, ChevronDown, ChevronUp, ShoppingCart, Download, Package } from "lucide-react";
import Link from "next/link";
import { usePriceUpdates } from '../../../lib/contexts/websocket';
import type { PriceMessage } from '../../../lib/services/websocket';
import { BalanceCard } from '@/components/wallet/BalanceCard';
import { GoldChart } from '@/components/wallet/GoldChart';
import { GoldTransactions } from '@/components/wallet/GoldTransactions';
import { Spinner, LoadingOverlay, SkeletonLoader } from '@/components/ui/spinner';
import { TransactionSkeleton } from '@/components/wallet/TransactionSkeleton';
import { toast } from '@/components/ui/use-toast';

// Types
interface Transaction {
  id: string;
  type: string;
  amount: number;
  created_at: string;
  status: string;
  tracking_code?: string;
}

export default function GoldWalletPage() {
  const { getWallet, getTransactions, getCurrentGoldPrice } = useSupabase();
  const [walletData, setWalletData] = useState<any>(null);
  const [goldPrice, setGoldPrice] = useState<number | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingWallet, setLoadingWallet] = useState(true);
  const [loadingTransactions, setLoadingTransactions] = useState(true);
  const [loadingPrice, setLoadingPrice] = useState(true);
  const [chartPeriod, setChartPeriod] = useState<"1w" | "1m" | "3m" | "1y">("1m");
  const [showAllTransactions, setShowAllTransactions] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [currentPrice, setCurrentPrice] = useState<number | null>(null);
  const [priceChange, setPriceChange] = useState<number>(1.2);
  const [priceChangePercent, setPriceChangePercent] = useState(+0.53);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [priceHistory, setPriceHistory] = useState([
    { time: '00:00', price: 3720000 },
    { time: '04:00', price: 3735000 },
    { time: '08:00', price: 3750000 },
    { time: '12:00', price: 3760000 },
    { time: '16:00', price: 3750000 },
    { time: '20:00', price: 3765000 },
    { time: '23:59', price: 3770000 },
  ]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoadingWallet(true);
        setLoadingTransactions(true);
        setLoadingPrice(true);
        
        // Fetch wallet data
        try {
          const wallet = await getWallet();
          setWalletData(wallet);
        } catch (error) {
          console.error("Error fetching wallet data:", error);
          toast({
            title: "خطا در دریافت اطلاعات کیف پول",
            description: "لطفا دوباره امتحان کنید",
            variant: "destructive"
          });
        } finally {
          setLoadingWallet(false);
        }
        
        // Fetch price data
        try {
          const price = await getCurrentGoldPrice();
          setGoldPrice(price);
        } catch (error) {
          console.error("Error fetching gold price:", error);
          toast({
            title: "خطا در دریافت قیمت طلا",
            description: "لطفا دوباره امتحان کنید",
            variant: "destructive"
          });
        } finally {
          setLoadingPrice(false);
        }
        
        // Fetch transactions
        try {
          const txs = await getTransactions({ type: 'buy', limit: 50 });
          setTransactions(txs || []);
        } catch (error) {
          console.error("Error fetching transactions:", error);
          toast({
            title: "خطا در دریافت تراکنش‌ها",
            description: "لطفا دوباره امتحان کنید",
            variant: "destructive"
          });
        } finally {
          setLoadingTransactions(false);
        }
      } catch (error) {
        console.error("Error in fetchData:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [getWallet, getTransactions, getCurrentGoldPrice]);

  // Calculate gold value in Toman (IRT)
  const goldValueInIRT = walletData?.gold_balance && goldPrice 
    ? Math.round(walletData.gold_balance * goldPrice) 
    : 0;

  // Use WebSocket for price updates
  const { 
    isConnected: isPriceSocketConnected,
    isConnecting: isPriceSocketConnecting,
    connectionState: priceConnectionState,
    latestMessage: latestPriceMessage
  } = usePriceUpdates(
    (message) => {
      // Handle price update message
      if (message.type === 'price' && message.asset === 'XAU') {
        const priceMsg = message as PriceMessage;
        setCurrentPrice(priceMsg.price);
        setPriceChange(priceMsg.change_24h);
        setPriceChangePercent(priceMsg.change_percent_24h);
        setLastUpdated(new Date());
        
        // Update price history
        setPriceHistory(prev => {
          const newHistory = [...prev];
          const now = new Date();
          const timeStr = now.getHours().toString().padStart(2, '0') + ':' + 
                          now.getMinutes().toString().padStart(2, '0');
          
          // Replace the last entry if it's within the last 5 minutes, 
          // otherwise add a new one
          if (newHistory.length > 0) {
            const lastEntry = newHistory[newHistory.length - 1];
            if (lastEntry && lastEntry.time) {
              const lastTime = lastEntry.time.split(':');
              const lastDate = new Date();
              lastDate.setHours(parseInt(lastTime[0], 10));
              lastDate.setMinutes(parseInt(lastTime[1], 10));
              
              if (now.getTime() - lastDate.getTime() < 5 * 60 * 1000) {
                newHistory[newHistory.length - 1] = { time: timeStr, price: priceMsg.price };
              } else {
                newHistory.push({ time: timeStr, price: priceMsg.price });
              }
            } else {
              newHistory.push({ time: timeStr, price: priceMsg.price });
            }
          } else {
            newHistory.push({ time: timeStr, price: priceMsg.price });
          }
          
          // Keep only the last 24 hours (24 data points in our mock)
          if (newHistory.length > 24) {
            newHistory.shift();
          }
          
          return newHistory;
        });
      }
    },
    true // Auto-connect on component mount
  );

  // Format price with commas
  const formatPrice = (price: number) => {
    return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  };

  // Custom tooltip for chart
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border border-gray-200 shadow-md rounded-md">
          <p className="text-sm font-medium">{`${label}`}</p>
          <p className="text-sm text-primary">{`${formatPrice(payload[0].value)} تومان`}</p>
        </div>
      );
    }
    return null;
  };

  // Get chart data based on selected period
  const getChartData = () => {
    // In a real implementation, we would filter based on the period
    // For now, we'll just return all price history
    return priceHistory;
  };

  const actionButtons = (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
      <Link href="/trading" className="bg-primary text-white text-center rounded-xl py-2 sm:py-3 flex items-center justify-center">
        <ShoppingCart className="w-4 h-4 ml-2" />
        <span className="text-sm sm:text-base">خرید و فروش</span>
      </Link>
      <Link href="/delivery" className="bg-white border border-primary text-primary text-center rounded-xl py-2 sm:py-3 flex items-center justify-center">
        <Download className="w-4 h-4 ml-2" />
        <span className="text-sm sm:text-base">درخواست تحویل</span>
      </Link>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6">
      <h1 className="text-2xl sm:text-3xl font-bold text-dark-500 mb-4 sm:mb-6">کیف پول طلا</h1>
      
      {loading ? (
        <div className="space-y-6">
          {/* Skeleton for BalanceCard */}
          <div className="shadow-[0px_2px_12px_0px_#00000014] border-[3px] border-white rounded-2xl p-3 sm:p-4 md:p-6 bg-white/45 mb-4 sm:mb-6 md:mb-8">
            <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-5 md:p-6 mb-4 md:mb-6">
              <div className="flex justify-between mb-4">
                <SkeletonLoader className="w-24 h-6 rounded" />
                <SkeletonLoader className="w-16 h-6 rounded" />
              </div>
              <SkeletonLoader className="w-48 h-10 rounded mb-2" />
              <SkeletonLoader className="w-36 h-5 rounded" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <SkeletonLoader className="h-10 rounded-xl" />
              <SkeletonLoader className="h-10 rounded-xl" />
            </div>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            {/* Skeleton for Chart */}
            <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-5 md:p-6 mb-4 sm:mb-5 md:mb-6">
              <div className="flex justify-between mb-4">
                <SkeletonLoader className="w-32 h-6 rounded" />
                <div className="flex space-x-1 space-x-reverse">
                  <SkeletonLoader className="w-10 h-6 rounded" />
                  <SkeletonLoader className="w-10 h-6 rounded" />
                  <SkeletonLoader className="w-10 h-6 rounded" />
                </div>
              </div>
              <SkeletonLoader className="h-48 sm:h-56 md:h-64 w-full rounded" />
            </div>
            
            {/* Skeleton for Transactions */}
            <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-5 md:p-6">
              <SkeletonLoader className="w-32 h-6 rounded mb-4" />
              <TransactionSkeleton count={3} />
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Gold Balance Card */}
          {loadingWallet ? (
            <div className="shadow-[0px_2px_12px_0px_#00000014] border-[3px] border-white rounded-2xl p-3 sm:p-4 md:p-6 bg-white/45 mb-4 sm:mb-6 md:mb-8">
              <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-5 md:p-6 mb-4 md:mb-6">
                <div className="flex justify-between mb-4">
                  <SkeletonLoader className="w-24 h-6 rounded" />
                  <SkeletonLoader className="w-16 h-6 rounded" />
                </div>
                <SkeletonLoader className="w-48 h-10 rounded mb-2" />
                <SkeletonLoader className="w-36 h-5 rounded" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <SkeletonLoader className="h-10 rounded-xl" />
                <SkeletonLoader className="h-10 rounded-xl" />
              </div>
            </div>
          ) : (
            <BalanceCard 
              title="موجودی طلا"
              balance={walletData?.gold_balance}
              currency="گرم"
              valueInUSD={goldValueInIRT}
              priceChange={priceChange}
              actionButtons={actionButtons}
            />
          )}
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            {/* Gold Price Chart */}
            {loadingPrice ? (
              <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-5 md:p-6 mb-4 sm:mb-5 md:mb-6">
                <div className="flex justify-between mb-4">
                  <SkeletonLoader className="w-32 h-6 rounded" />
                  <div className="flex space-x-1 space-x-reverse">
                    <SkeletonLoader className="w-10 h-6 rounded" />
                    <SkeletonLoader className="w-10 h-6 rounded" />
                    <SkeletonLoader className="w-10 h-6 rounded" />
                  </div>
                </div>
                <SkeletonLoader className="h-48 sm:h-56 md:h-64 w-full rounded" />
              </div>
            ) : (
              <GoldChart priceData={getChartData()} timeframe="1D" />
            )}
            
            {/* Transactions History */}
            {loadingTransactions ? (
              <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-5 md:p-6">
                <SkeletonLoader className="w-32 h-6 rounded mb-4" />
                <TransactionSkeleton count={3} />
              </div>
            ) : (
              <GoldTransactions transactions={transactions} />
            )}
          </div>
        </>
      )}
    </div>
  );
} 