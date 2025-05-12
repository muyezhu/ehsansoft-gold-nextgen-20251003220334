"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { 
  ArrowUp, 
  ArrowDown, 
  TrendingUp, 
  ChevronDown, 
  ChevronUp, 
  ShoppingCart, 
  Download,
  Bitcoin,
  Wallet
} from "lucide-react";
import { formatNumber, formatPrice } from "@/lib/utils";
import { useSupabase } from "@/hooks/useSupabase";

// Types
type CryptoBalance = {
  asset: string;
  amount: number;
  price: number;
};

type Transaction = {
  id: string;
  type: 'buy' | 'sell' | 'deposit' | 'withdraw';
  asset: string;
  amount: number;
  price: number;
  totalAmount: number;
  timestamp: string;
  status: 'pending' | 'completed' | 'failed';
};

export default function CryptoWalletPage() {
  // States
  const [cryptoBalances, setCryptoBalances] = useState<CryptoBalance[]>([
    { asset: 'BTC', amount: 0.05, price: 1500000000 },
    { asset: 'ETH', amount: 1.2, price: 95000000 },
    { asset: 'USDT', amount: 500, price: 50000 }
  ]);
  const [transactions, setTransactions] = useState<Transaction[]>([
    {
      id: '1',
      type: 'buy',
      asset: 'BTC',
      amount: 0.01,
      price: 1490000000,
      totalAmount: 14900000,
      timestamp: new Date(Date.now() - 86400000 * 2).toISOString(),
      status: 'completed'
    },
    {
      id: '2',
      type: 'sell',
      asset: 'ETH',
      amount: 0.5,
      price: 93000000,
      totalAmount: 46500000,
      timestamp: new Date(Date.now() - 86400000 * 5).toISOString(),
      status: 'completed'
    },
    {
      id: '3',
      type: 'deposit',
      asset: 'USDT',
      amount: 100,
      price: 50000,
      totalAmount: 5000000,
      timestamp: new Date(Date.now() - 86400000 * 10).toISOString(),
      status: 'completed'
    }
  ]);
  const [loading, setLoading] = useState(false);
  const [showAllTransactions, setShowAllTransactions] = useState(false);
  
  // Calculate total portfolio value
  const totalPortfolioValue = cryptoBalances.reduce(
    (total, crypto) => total + (crypto.amount * crypto.price),
    0
  );
  
  // Format date for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("fa-IR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(date);
  };
  
  // Get icon for crypto asset
  const getCryptoIcon = (asset: string) => {
    switch (asset.toUpperCase()) {
      case 'BTC':
        return <Bitcoin className="w-5 h-5 text-[#F7931A]" />;
      case 'ETH':
        return <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 2L5 12L12 15V2Z" fill="#627EEA" fillOpacity="0.5" />
          <path d="M12 2L19 12L12 15V2Z" fill="#627EEA" />
          <path d="M12 15L5 12L12 22V15Z" fill="#627EEA" fillOpacity="0.5" />
          <path d="M12 15L19 12L12 22V15Z" fill="#627EEA" />
        </svg>;
      case 'USDT':
        return <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z" fill="#26A17B" />
          <path d="M12 6V8.5M12 8.5H8.5V11H15.5V8.5H12Z" stroke="white" strokeWidth="1.5" />
          <path d="M12 11V17" stroke="white" strokeWidth="1.5" />
        </svg>;
      default:
        return <Wallet className="w-5 h-5 text-primary" />;
    }
  };
  
  return (
    <div className="flex flex-col min-h-screen">
      <div className="flex-1 p-6">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-3xl font-bold text-dark-500 mb-6">کیف پول ارز دیجیتال</h1>
          
          {loading ? (
            <div className="grid place-items-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
            </div>
          ) : (
            <>
              {/* Wallet Overview */}
              <div className="shadow-[0px_2px_12px_0px_#00000014] border-[3px] border-white rounded-2xl p-4 md:p-6 bg-white/45 mb-8">
                <div className="bg-white rounded-2xl border border-gray-100 p-6 mb-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-bold text-dark-500 text-lg">ارزش پورتفولیو</h2>
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                      <Wallet className="w-5 h-5 text-primary" />
                    </div>
                  </div>
                  
                  <div className="mb-2">
                    <span className="text-3xl font-bold text-dark-500">
                      {formatNumber(totalPortfolioValue)}
                    </span>
                    <span className="text-dark-300 mr-2">تومان</span>
                  </div>
                  
                  <div className="text-sm text-success flex items-center mb-6">
                    <ArrowUp className="w-4 h-4 ml-1" />
                    <span>۲.۷٪ افزایش از هفته گذشته</span>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <Link 
                      href="/trading/crypto" 
                      className="bg-primary text-white text-center rounded-xl py-3 flex items-center justify-center"
                    >
                      <ShoppingCart className="w-4 h-4 ml-2" />
                      خرید و فروش
                    </Link>
                    <Link
                      href="/wallet/crypto/withdraw"
                      className="bg-white border border-primary text-primary text-center rounded-xl py-3 flex items-center justify-center"
                    >
                      <Download className="w-4 h-4 ml-2" />
                      برداشت
                    </Link>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {cryptoBalances.map((crypto) => (
                    <div key={crypto.asset} className="bg-white rounded-2xl border border-gray-100 p-6">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="font-bold text-dark-500 text-lg">{crypto.asset}</h3>
                        <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center">
                          {getCryptoIcon(crypto.asset)}
                        </div>
                      </div>
                      
                      <div className="mb-2">
                        <span className="text-2xl font-bold text-dark-500">
                          {crypto.amount.toLocaleString('en-US', { maximumFractionDigits: 8 })}
                        </span>
                      </div>
                      
                      <div className="text-dark-300 text-sm mb-4">
                        ارزش: {formatNumber(crypto.amount * crypto.price)} تومان
                      </div>
                      
                      <div className="text-xs text-success">
                        قیمت: {formatNumber(crypto.price)} تومان
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              
              {/* Transactions */}
              <div className="shadow-[0px_2px_12px_0px_#00000014] border-[3px] border-white rounded-2xl p-4 md:p-6 bg-white/45">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="font-bold text-dark-500 text-lg">تاریخچه معاملات ارز دیجیتال</h2>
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
                        <th className="py-3 px-4 text-right text-dark-300 font-medium">ارز</th>
                        <th className="py-3 px-4 text-right text-dark-300 font-medium">مقدار</th>
                        <th className="py-3 px-4 text-right text-dark-300 font-medium">قیمت واحد</th>
                        <th className="py-3 px-4 text-right text-dark-300 font-medium">مبلغ کل</th>
                        <th className="py-3 px-4 text-right text-dark-300 font-medium">تاریخ</th>
                        <th className="py-3 px-4 text-right text-dark-300 font-medium">وضعیت</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(showAllTransactions ? transactions : transactions.slice(0, 3)).map((tx) => (
                        <tr key={tx.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-4 px-4">
                            <div className="flex items-center">
                              <div className={`w-8 h-8 rounded-full ${
                                tx.type === 'buy' || tx.type === 'deposit' ? 'bg-success/10' : 'bg-danger/10'
                              } flex items-center justify-center ml-3`}>
                                {tx.type === 'buy' || tx.type === 'deposit' ? (
                                  <ArrowDown className="w-4 h-4 text-success" />
                                ) : (
                                  <ArrowUp className="w-4 h-4 text-danger" />
                                )}
                              </div>
                              <span className="text-dark-500">
                                {tx.type === 'buy' 
                                  ? 'خرید' 
                                  : tx.type === 'sell' 
                                    ? 'فروش'
                                    : tx.type === 'deposit'
                                      ? 'واریز'
                                      : 'برداشت'}
                              </span>
                            </div>
                          </td>
                          <td className="py-4 px-4">
                            <div className="flex items-center">
                              <div className="w-6 h-6 rounded-full flex items-center justify-center ml-2">
                                {getCryptoIcon(tx.asset)}
                              </div>
                              <span className="text-dark-500">{tx.asset}</span>
                            </div>
                          </td>
                          <td className="py-4 px-4">
                            <span className="text-dark-500">
                              {tx.amount.toLocaleString('en-US', { maximumFractionDigits: 8 })}
                            </span>
                          </td>
                          <td className="py-4 px-4">
                            <span className="text-dark-500">{formatNumber(tx.price)} تومان</span>
                          </td>
                          <td className="py-4 px-4">
                            <span className="text-dark-500">{formatNumber(tx.totalAmount)} تومان</span>
                          </td>
                          <td className="py-4 px-4">
                            <span className="text-dark-500">{formatDate(tx.timestamp)}</span>
                          </td>
                          <td className="py-4 px-4">
                            <span className={`px-2 py-1 rounded-lg text-xs ${
                              tx.status === 'completed' 
                                ? 'bg-success/10 text-success' 
                                : tx.status === 'pending'
                                  ? 'bg-warning/10 text-warning'
                                  : 'bg-danger/10 text-danger'
                            }`}>
                              {tx.status === 'completed' 
                                ? 'تکمیل شده' 
                                : tx.status === 'pending'
                                  ? 'در حال انجام'
                                  : 'ناموفق'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
} 