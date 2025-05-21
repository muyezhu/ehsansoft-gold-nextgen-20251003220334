"use client";

import { useState, useEffect } from "react";
import Navbar from "../../../components/Navbar";
import Sidebar from "../../../components/Sidebar";
import { useSupabase } from "../../../hooks/useSupabase";
import { ArrowUp, ArrowDown, TrendingUp, ChevronDown, ChevronUp, ShoppingCart, Download, Package } from "lucide-react";
import Link from "next/link";

export default function GoldWalletPage() {
  const { getWallet, getTransactions, getCurrentGoldPrice } = useSupabase();
  const [walletData, setWalletData] = useState<any>(null);
  const [goldPrice, setGoldPrice] = useState<number | null>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [chartPeriod, setChartPeriod] = useState<"1w" | "1m" | "3m" | "1y">("1m");
  const [showAllTransactions, setShowAllTransactions] = useState(false);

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

  // Mock price history data for chart
  const priceHistoryData = [
    { date: "1402/01/01", price: 22500000 },
    { date: "1402/01/15", price: 23100000 },
    { date: "1402/02/01", price: 23800000 },
    { date: "1402/02/15", price: 24200000 },
    { date: "1402/03/01", price: 25000000 },
    { date: "1402/03/15", price: 25500000 },
    { date: "1402/04/01", price: 26000000 },
    { date: "1402/04/15", price: 25800000 },
  ];

  // Get data based on selected period
  const getChartData = () => {
    if (chartPeriod === "1w") return priceHistoryData.slice(-2);
    if (chartPeriod === "1m") return priceHistoryData.slice(-4);
    if (chartPeriod === "3m") return priceHistoryData.slice(-6);
    return priceHistoryData;
  };

  // Calculate max price for chart scaling
  const chartData = getChartData();
  const maxPrice = Math.max(...chartData.map(p => p.price)) * 1.1;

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
                          {goldPrice?.toLocaleString()} 
                        </span>
                        <span className="text-dark-300 mr-2">تومان</span>
                      </div>
                      
                      <div className="text-sm text-success flex items-center mb-6">
                        <ArrowUp className="w-4 h-4 ml-1" />
                        <span>۳.۲٪ افزایش از هفته گذشته</span>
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
                      
                      {/* Simple price chart */}
                      <div className="mt-4 h-32 relative">
                        <svg className="w-full h-full" preserveAspectRatio="none">
                          <path
                            d={`
                              M 0 ${(1 - chartData[0].price / maxPrice) * 120}
                              ${chartData.map((item, index) => {
                                const x = (index / (chartData.length - 1)) * 100;
                                const y = (1 - item.price / maxPrice) * 120;
                                return `L ${x}% ${y}`;
                              }).join(" ")}
                            `}
                            stroke="#7C3AED"
                            strokeWidth="2"
                            fill="none"
                          />
                        </svg>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Pending Transactions */}
                {transactions.filter(tx => tx.status === 'pending').length > 0 && (
                  <div className="shadow-[0px_2px_12px_0px_#00000014] border-[3px] border-yellow-100 rounded-2xl p-4 md:p-6 bg-amber-50/45 mb-8">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="font-bold text-dark-500 text-lg">تراکنش‌های در انتظار تایید</h2>
                    </div>
                    
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[700px]">
                        <thead>
                          <tr className="border-b border-amber-200">
                            <th className="py-3 px-4 text-right text-dark-300 font-medium">نوع تراکنش</th>
                            <th className="py-3 px-4 text-right text-dark-300 font-medium">مقدار (گرم)</th>
                            <th className="py-3 px-4 text-right text-dark-300 font-medium">قیمت هر گرم</th>
                            <th className="py-3 px-4 text-right text-dark-300 font-medium">مبلغ کل</th>
                            <th className="py-3 px-4 text-right text-dark-300 font-medium">تاریخ</th>
                            <th className="py-3 px-4 text-right text-dark-300 font-medium">وضعیت</th>
                          </tr>
                        </thead>
                        <tbody>
                          {transactions.filter(tx => tx.status === 'pending').map((tx, index) => (
                            <tr key={tx.id || `pending-${index}`} className="border-b border-amber-200 hover:bg-amber-100/50">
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
                                <span className="text-dark-500">{(tx.amount * (tx.gold_price || 0)).toLocaleString()} تومان</span>
                              </td>
                              <td className="py-4 px-4">
                                <span className="text-dark-500">
                                  {new Date(tx.created_at).toLocaleDateString('fa-IR').replace(/\//g, '/')}
                                </span>
                              </td>
                              <td className="py-4 px-4">
                                <span className="inline-block py-1 px-3 rounded-full bg-warning/10 text-warning text-sm">
                                  در انتظار تایید
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    
                    <div className="mt-4 p-3 bg-amber-100/50 rounded-lg text-sm text-dark-500">
                      <p>تراکنش‌های در انتظار تایید، پس از تایید سیستم به موجودی شما اضافه می‌شوند. این فرایند ممکن است تا ۲۴ ساعت زمان ببرد.</p>
                    </div>
                  </div>
                )}
                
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