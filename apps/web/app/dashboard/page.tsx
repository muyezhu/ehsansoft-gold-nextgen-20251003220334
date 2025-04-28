"use client";

import { useState, useEffect } from "react";
import { Navbar } from "../../components/Navbar";
import { Sidebar } from "../../components/Sidebar";
import { ArrowUp, ArrowDown, TrendingUp, Wallet, Clock, ShoppingCart, CreditCard, PieChart, DollarSign, Package, Gift } from "lucide-react";
import { useSupabase } from "../../hooks/useSupabase";
import Link from "next/link";

export default function DashboardPage() {
  const { getWallet, getCurrentGoldPrice } = useSupabase();
  const [walletData, setWalletData] = useState<any>(null);
  const [goldPrice, setGoldPrice] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const wallet = await getWallet();
        const price = await getCurrentGoldPrice();
        
        setWalletData(wallet);
        setGoldPrice(price);
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [getWallet, getCurrentGoldPrice]);

  // Mock recent transactions data
  const recentTransactions = [
    { id: 1, type: "buy", amount: 0.5, price: 25800000, date: "1402/02/15" },
    { id: 2, type: "deposit", amount: 50000000, price: null, date: "1402/02/10" },
    { id: 3, type: "withdraw", amount: 20000000, price: null, date: "1402/02/05" },
  ];

  // Calculate gold value in Toman (IRT)
  const goldValueInIRT = walletData?.gold_balance && goldPrice 
    ? Math.round(walletData.gold_balance * goldPrice) 
    : 0;

  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-6xl mx-auto">
            <h1 className="text-3xl font-bold text-dark-500 mb-6">داشبورد</h1>
            
            {loading ? (
              <div className="grid place-items-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
              </div>
            ) : (
              <>
                {/* Overview Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {/* IRT Wallet Card */}
                  <div className="bg-white rounded-lg shadow p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600">موجودی ریالی</p>
                        <p className="text-2xl font-semibold mt-1">۱۲,۵۰۰,۰۰۰ ریال</p>
                      </div>
                      <div className="h-12 w-12 bg-blue-100 rounded-full flex items-center justify-center">
                        <Wallet className="h-6 w-6 text-blue-600" />
                      </div>
                    </div>
                  </div>

                  {/* Gold Wallet Card */}
                  <div className="bg-white rounded-lg shadow p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600">موجودی طلا</p>
                        <p className="text-2xl font-semibold mt-1">۲.۵۴۵ گرم</p>
                      </div>
                      <div className="h-12 w-12 bg-yellow-100 rounded-full flex items-center justify-center">
                        <TrendingUp className="h-6 w-6 text-yellow-600" />
                      </div>
                    </div>
                  </div>

                  {/* Active Orders Card */}
                  <div className="bg-white rounded-lg shadow p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600">سفارشات فعال</p>
                        <p className="text-2xl font-semibold mt-1">۳ سفارش</p>
                      </div>
                      <div className="h-12 w-12 bg-green-100 rounded-full flex items-center justify-center">
                        <Package className="h-6 w-6 text-green-600" />
                      </div>
                    </div>
                  </div>

                  {/* Rewards Card */}
                  <div className="bg-white rounded-lg shadow p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600">امتیازات</p>
                        <p className="text-2xl font-semibold mt-1">۱,۲۳۴</p>
                      </div>
                      <div className="h-12 w-12 bg-purple-100 rounded-full flex items-center justify-center">
                        <Gift className="h-6 w-6 text-purple-600" />
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Quick Actions */}
                <div className="bg-white rounded-lg shadow p-6">
                  <h2 className="text-lg font-semibold mb-4">دسترسی سریع</h2>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <button className="p-4 text-center border rounded-lg hover:bg-gray-50">
                      <Package className="h-6 w-6 mx-auto text-blue-600" />
                      <span className="block mt-2 text-sm">خرید سریع</span>
                    </button>
                    <button className="p-4 text-center border rounded-lg hover:bg-gray-50">
                      <Wallet className="h-6 w-6 mx-auto text-green-600" />
                      <span className="block mt-2 text-sm">افزایش موجودی</span>
                    </button>
                    <button className="p-4 text-center border rounded-lg hover:bg-gray-50">
                      <Gift className="h-6 w-6 mx-auto text-purple-600" />
                      <span className="block mt-2 text-sm">کارت هدیه</span>
                    </button>
                    <button className="p-4 text-center border rounded-lg hover:bg-gray-50">
                      <TrendingUp className="h-6 w-6 mx-auto text-yellow-600" />
                      <span className="block mt-2 text-sm">نمودار قیمت</span>
                    </button>
                  </div>
                </div>
                
                {/* Recent Transactions */}
                <div className="bg-white rounded-lg shadow overflow-hidden">
                  <div className="p-6">
                    <h2 className="text-lg font-semibold">تراکنش‌های اخیر</h2>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500">تاریخ</th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500">نوع</th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500">مقدار</th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500">وضعیت</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {recentTransactions.map((tx) => (
                          <tr key={tx.id}>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{tx.date}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{tx.type === 'buy' ? 'خرید طلا' : tx.type === 'deposit' ? 'افزایش موجودی' : 'برداشت وجه'}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{tx.type === 'buy' ? `${tx.amount} گرم` : `${tx.amount.toLocaleString()} تومان`}</td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-success/10 text-success">
                                تکمیل شده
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
    </div>
  );
} 