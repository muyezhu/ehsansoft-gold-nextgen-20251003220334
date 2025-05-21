"use client";

import React, { useState, useEffect } from 'react';
import Navbar from "../../../components/Navbar";
import Sidebar from "../../../components/Sidebar";
import { useSupabase } from "../../../hooks/useSupabase";
import { ArrowUp, ArrowDown, TrendingUp, ChevronDown, ChevronUp, ShoppingCart, Download, Package } from "lucide-react";
import Link from "next/link";
import { usePriceUpdates } from '../../../lib/contexts/websocket';
import type { PriceMessage } from '../../../lib/services/websocket';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../../../components/ui/card';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '../../../components/ui/tabs';
import {
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  RefreshCw,
  Wallet,
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function GoldWalletPage() {
  const { getWallet, getTransactions, getCurrentGoldPrice } = useSupabase();
  const [walletData, setWalletData] = useState<any>(null);
  const [goldPrice, setGoldPrice] = useState<number | null>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [chartPeriod, setChartPeriod] = useState<"1w" | "1m" | "3m" | "1y">("1m");
  const [showAllTransactions, setShowAllTransactions] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [currentPrice, setCurrentPrice] = useState(3770000);
  const [priceChange, setPriceChange] = useState(+20000);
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
        const wallet = await getWallet();
        const price = await getCurrentGoldPrice();
        const txs = await getTransactions({ type: 'buy', limit: 50 });
        
        setWalletData(wallet);
        setGoldPrice(price);
        setTransactions(txs || []);
      } catch (error) {
        console.error("Error fetching wallet data:", error);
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

  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-6xl mx-auto">
            <h1 className="text-3xl font-bold text-dark-500 mb-6">کیف پول طلا</h1>
            
            {loading ? (
              <div className="grid place-items-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
              </div>
            ) : (
              <>
                {/* Wallet Overview */}
                <div className="shadow-[0px_2px_12px_0px_#00000014] border-[3px] border-white rounded-2xl p-4 md:p-6 bg-white/45 mb-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white rounded-2xl border border-gray-100 p-6">
                      <div className="flex items-center justify-between mb-4">
                        <h2 className="font-bold text-dark-500 text-lg">موجودی طلای شما</h2>
                        <div className="w-10 h-10 rounded-xl bg-warning/10 flex items-center justify-center">
                          <Package className="w-5 h-5 text-warning" />
                        </div>
                      </div>
                      
                      <div className="mb-4">
                        <span className="text-3xl font-bold text-dark-500" data-testid="gold-balance">
                          {walletData?.gold_balance?.toFixed(3)} 
                        </span>
                        <span className="text-dark-300 mr-2">گرم</span>
                      </div>
                      
                      <div className="text-dark-300 text-sm mb-6">
                        ارزش تقریبی: {goldValueInIRT.toLocaleString()} تومان
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <Link href="/fast-buy" className="bg-primary text-white text-center rounded-xl py-3 flex items-center justify-center">
                          <ShoppingCart className="w-4 h-4 ml-2" />
                          خرید و فروش
                        </Link>
                        <Link href="/delivery/request" className="bg-white border border-primary text-primary text-center rounded-xl py-3 flex items-center justify-center">
                          <Download className="w-4 h-4 ml-2" />
                          درخواست تحویل
                        </Link>
                      </div>
                    </div>
                    
                    <div className="bg-white rounded-2xl border border-gray-100 p-6">
                      <div className="flex items-center justify-between mb-4">
                        <h2 className="font-bold text-dark-500 text-lg">قیمت لحظه‌ای طلا</h2>
                        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                          <TrendingUp className="w-5 h-5 text-primary" />
                        </div>
                      </div>
                      
                      <div className="mb-2">
                        <span className="text-3xl font-bold text-dark-500">
                          {formatPrice(currentPrice)} 
                        </span>
                        <span className="text-dark-300 mr-2">تومان</span>
                      </div>
                      
                      <div className="text-sm text-success flex items-center mb-6">
                        <ArrowUp className="w-4 h-4 ml-1" />
                        <span>{formatPrice(Math.abs(priceChange))} تومان</span>
                        <span className="mx-1">({Math.abs(priceChangePercent).toFixed(2)}%)</span>
                      </div>
                      
                      <div className="flex gap-3">
                        <button 
                          className={`px-3 py-1 text-sm rounded-lg ${chartPeriod === "1w" ? "bg-primary text-white" : "bg-gray-100 text-dark-400"}`}
                          onClick={() => setChartPeriod("1w")}
                        >
                          هفتگی
                        </button>
                        <button 
                          className={`px-3 py-1 text-sm rounded-lg ${chartPeriod === "1m" ? "bg-primary text-white" : "bg-gray-100 text-dark-400"}`}
                          onClick={() => setChartPeriod("1m")}
                        >
                          ماهانه
                        </button>
                        <button 
                          className={`px-3 py-1 text-sm rounded-lg ${chartPeriod === "3m" ? "bg-primary text-white" : "bg-gray-100 text-dark-400"}`}
                          onClick={() => setChartPeriod("3m")}
                        >
                          سه ماهه
                        </button>
                        <button 
                          className={`px-3 py-1 text-sm rounded-lg ${chartPeriod === "1y" ? "bg-primary text-white" : "bg-gray-100 text-dark-400"}`}
                          onClick={() => setChartPeriod("1y")}
                        >
                          سالانه
                        </button>
                      </div>
                      
                      {/* Recharts LineChart for price */}
                      <div className="mt-4 h-40">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart
                            data={getChartData()}
                            margin={{ top: 5, right: 10, left: 10, bottom: 5 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                            <XAxis 
                              dataKey="time" 
                              axisLine={false}
                              tickLine={false}
                              tickMargin={8}
                              tick={{ fontSize: 10 }}
                              minTickGap={15}
                            />
                            <YAxis 
                              hide 
                              domain={[(dataMin: number) => dataMin * 0.995, (dataMax: number) => dataMax * 1.005]} 
                            />
                            <Tooltip content={<CustomTooltip />} />
                            <Line
                              type="monotone"
                              dataKey="price"
                              stroke="#7C3AED"
                              strokeWidth={2}
                              dot={false}
                              activeDot={{ r: 6, fill: "#7C3AED", stroke: "#ffffff", strokeWidth: 2 }}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                      
                      {/* Connection status indicator */}
                      <div className="mt-2 flex items-center justify-end text-xs text-gray-500">
                        {isPriceSocketConnected ? (
                          <div className="flex items-center">
                            <span className="inline-block w-2 h-2 rounded-full bg-green-500 mr-2"></span>
                            <span>زنده</span>
                          </div>
                        ) : (
                          <div className="flex items-center">
                            <span className="inline-block w-2 h-2 rounded-full bg-red-500 mr-2"></span>
                            <span>آفلاین</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Transactions */}
                <div className="shadow-[0px_2px_12px_0px_#00000014] border-[3px] border-white rounded-2xl p-4 md:p-6 bg-white/45">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="font-bold text-dark-500 text-lg">تاریخچه معاملات طلا</h2>
                    <button
                      onClick={() => setShowAllTransactions(!showAllTransactions)}
                      className="text-primary text-sm hover:underline flex items-center"
                    >
                      {showAllTransactions ? (
                        <>
                          نمایش کمتر
                          <ChevronUp className="mr-1 w-4 h-4" />
                        </>
                      ) : (
                        <>
                          نمایش همه
                          <ChevronDown className="mr-1 w-4 h-4" />
                        </>
                      )}
                    </button>
                  </div>
                  
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[700px]">
                      <thead>
                        <tr className="border-b border-gray-100">
                          <th className="py-3 px-4 text-right text-dark-300 font-medium">نوع تراکنش</th>
                          <th className="py-3 px-4 text-right text-dark-300 font-medium">مقدار (گرم)</th>
                          <th className="py-3 px-4 text-right text-dark-300 font-medium">قیمت هر گرم</th>
                          <th className="py-3 px-4 text-right text-dark-300 font-medium">مبلغ کل</th>
                          <th className="py-3 px-4 text-right text-dark-300 font-medium">تاریخ</th>
                          <th className="py-3 px-4 text-right text-dark-300 font-medium">وضعیت</th>
                        </tr>
                      </thead>
                      <tbody>
                        {/* Show either all transactions or just the first 5 */}
                        {(showAllTransactions ? transactions : transactions.slice(0, 5)).map((tx, index) => (
                          <tr key={tx.id || index} className="border-b border-gray-100 hover:bg-gray-50">
                            <td className="py-4 px-4">
                              <div className="flex items-center">
                                <div className={`w-8 h-8 rounded-full ${
                                  tx.type === 'buy' ? 'bg-success/10' : 'bg-danger/10'
                                } flex items-center justify-center ml-3`}>
                                  {tx.type === 'buy' ? (
                                    <ArrowDown className="w-4 h-4 text-success" />
                                  ) : (
                                    <ArrowUp className="w-4 h-4 text-danger" />
                                  )}
                                </div>
                                <span className="text-dark-500">
                                  {tx.type === 'buy' ? 'خرید طلا' : 'فروش طلا'}
                                </span>
                              </div>
                            </td>
                            <td className="py-4 px-4">
                              <span className="text-dark-500">{tx.amount.toFixed(3)}</span>
                            </td>
                            <td className="py-4 px-4">
                              <span className="text-dark-500">{tx.gold_price?.toLocaleString()} تومان</span>
                            </td>
                            <td className="py-4 px-4">
                              <span className="text-dark-500">{(tx.amount * tx.gold_price).toLocaleString()} تومان</span>
                            </td>
                            <td className="py-4 px-4">
                              {/* Format date: 1402/05/12 */}
                              <span className="text-dark-500">
                                {new Date(tx.created_at).toLocaleDateString('fa-IR').replace(/\//g, '/')}
                              </span>
                            </td>
                            <td className="py-4 px-4">
                              <span className={`inline-block py-1 px-3 rounded-full ${
                                tx.status === 'completed' ? 'bg-success/10 text-success' : 
                                tx.status === 'pending' ? 'bg-warning/10 text-warning' : 
                                'bg-danger/10 text-danger'
                              } text-sm`}>
                                {tx.status === 'completed' ? 'تکمیل شده' : 
                                 tx.status === 'pending' ? 'در انتظار تایید' : 'ناموفق'}
                              </span>
                            </td>
                          </tr>
                        ))}
                        
                        {transactions.length === 0 && (
                          <tr>
                            <td colSpan={6} className="py-8 text-center text-dark-300">
                              هیچ تراکنشی یافت نشد.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                  
                  <div className="mt-6 flex justify-center">
                    <Link href="/activity" className="bg-white border border-gray-200 text-dark-500 px-4 py-2 rounded-lg hover:bg-gray-50">
                      مشاهده همه تراکنش‌ها
                    </Link>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
} 