"use client";

import { useState } from 'react';
import Link from 'next/link';
import { useSupabase } from "../../../hooks/useSupabase";
import Navbar from "../../../components/Navbar";
import Sidebar from "../../../components/Sidebar";

        export default function CustomerPanel() {
  // Mock user data
  const userData = {
    name: "سارا احمدی",
    lastLogin: "2023-04-19 15:42",
    notifications: 3,
    accountLevel: "طلایی",
    balance: {
      gold: 2.45,
      currency: 3750500,
    },
    goldPrice: {
      current: 1987.34,
      change: 12.89,
      changePercentage: 0.65,
    },
  };

  // Mock recent transactions
  const recentTransactions = [
    { id: 1, date: '2023-04-18 14:32', type: 'خرید', amount: 0.5, price: 1985.23, status: 'تکمیل شده' },
    { id: 2, date: '2023-04-15 09:12', type: 'فروش', amount: 0.2, price: 1992.45, status: 'تکمیل شده' },
    { id: 3, date: '2023-04-10 16:45', type: 'واریز', amount: 5000000, price: null, status: 'تکمیل شده' },
  ];

  // Mock active orders
  const activeOrders = [
    { id: 101, createdAt: '2023-04-16 10:22', type: 'خرید محدود', amount: 0.3, price: 1950.00, filled: '0%', status: 'فعال' },
    { id: 102, createdAt: '2023-04-17 11:15', type: 'فروش استاپ', amount: 0.5, price: 2020.00, filled: '0%', status: 'فعال' },
  ];

          return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-7xl mx-auto">
            {/* Welcome header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 text-right">
              <div>
                <h1 className="text-2xl font-bold mb-1">خوش آمدید، {userData.name}</h1>
                <p className="text-slate-500 text-sm">آخرین ورود: {userData.lastLogin}</p>
              </div>
              <div className="flex mt-4 md:mt-0">
                <button className="relative mr-4 bg-white border border-gray-300 rounded-xl px-3 py-2">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" />
                  </svg>
                  {userData.notifications > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-4 h-4 flex items-center justify-center text-xs">
                      {userData.notifications}
                    </span>
                  )}
                </button>
                <button className="flex items-center bg-white border border-gray-300 rounded-xl px-3 py-2">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 ml-2" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
                  </svg>
                  تنظیمات
                </button>
              </div>
            </div>

            {/* Account summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="bg-white p-6 rounded-2xl shadow-sm">
                <h2 className="text-lg font-semibold mb-4 text-right">خلاصه حساب</h2>
                <div className="space-y-4 text-right">
                  <div>
                    <p className="text-sm text-slate-500">سطح حساب</p>
                    <div className="flex items-center">
                      <span className="text-lg font-semibold">{userData.accountLevel}</span>
                      <span className="mr-2 px-2 py-0.5 bg-amber-100 text-amber-800 text-xs rounded-full">
                        ویژه
                      </span>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-slate-200">
                    <p className="text-sm text-slate-500">وضعیت احراز هویت</p>
                    <div className="flex items-center">
                      <span className="text-lg font-semibold">تایید شده</span>
                      <svg className="h-5 w-5 text-green-500 mr-2" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-slate-200">
                    <p className="text-sm text-slate-500">امنیت دو مرحله‌ای</p>
                    <div className="flex items-center">
                      <span className="text-lg font-semibold">فعال</span>
                      <svg className="h-5 w-5 text-green-500 mr-2" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                    </div>
                  </div>
                </div>
                <button className="w-full mt-4 bg-white border border-gray-300 rounded-xl px-4 py-2">مشاهده پروفایل</button>
              </div>
              
              <div className="bg-white p-6 rounded-2xl shadow-sm">
                <h2 className="text-lg font-semibold mb-4 text-right">موجودی طلا</h2>
                <div className="flex items-baseline mb-1 justify-end">
                  <span className="text-sm text-amber-600 mr-2">گرم</span>
                  <span className="text-2xl font-bold">{userData.balance.gold.toFixed(3)}</span>
                </div>
                <p className="text-sm text-slate-500 mb-4 text-right">~ {(userData.balance.gold * userData.goldPrice.current).toLocaleString()} تومان</p>
                
                <div className="flex items-center mb-6 justify-end">
                  <span className="text-sm text-slate-500">۲۴ ساعت</span>
                  <div className="flex items-center mr-4">
                    <span className={`text-sm ${userData.goldPrice.change >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                      {userData.goldPrice.change >= 0 ? '+' : ''}{userData.goldPrice.change} ({userData.goldPrice.changePercentage >= 0 ? '+' : ''}{userData.goldPrice.changePercentage}%)
                    </span>
                    <span className={`inline-block w-3 h-3 rounded-full ${userData.goldPrice.change >= 0 ? 'bg-green-500' : 'bg-red-500'} mr-1`}></span>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-2">
                  <Link href="/fast-buy" className="bg-amber-500 text-white text-center rounded-xl py-2 px-4">خرید</Link>
                  <Link href="/fast-buy" className="bg-white border border-gray-300 text-gray-700 text-center rounded-xl py-2 px-4">فروش</Link>
                </div>
              </div>
              
              <div className="bg-white p-6 rounded-2xl shadow-sm">
                <h2 className="text-lg font-semibold mb-4 text-right">موجودی ریالی</h2>
                <div className="flex items-baseline mb-1 justify-end">
                  <span className="text-sm mr-2">تومان</span>
                  <span className="text-2xl font-bold">{userData.balance.currency.toLocaleString()}</span>
                </div>
                <p className="text-sm text-slate-500 mb-6 text-right">~ ${(userData.balance.currency / 500000).toLocaleString()}</p>
                
                <div className="grid grid-cols-2 gap-2">
                  <Link href="/funds/increase" className="bg-white border border-gray-300 text-gray-700 text-center rounded-xl py-2 px-4">افزایش موجودی</Link>
                  <Link href="/funds/withdraw" className="bg-white border border-gray-300 text-gray-700 text-center rounded-xl py-2 px-4">برداشت وجه</Link>
                </div>
              </div>
            </div>

            {/* Quick actions */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              <Link href="/fast-buy" className="bg-white p-4 rounded-2xl shadow-sm hover:bg-slate-50 transition-colors cursor-pointer">
                <div className="flex flex-col items-center text-center">
                  <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center mb-3">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <span className="font-medium">معاملات طلا</span>
                </div>
              </Link>
              <Link href="/automatic-buysell" className="bg-white p-4 rounded-2xl shadow-sm hover:bg-slate-50 transition-colors cursor-pointer">
                <div className="flex flex-col items-center text-center">
                  <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mb-3">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                  </div>
                  <span className="font-medium">معاملات خودکار</span>
                </div>
              </Link>
              <Link href="/delivery/request" className="bg-white p-4 rounded-2xl shadow-sm hover:bg-slate-50 transition-colors cursor-pointer">
                <div className="flex flex-col items-center text-center">
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mb-3">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                    </svg>
                  </div>
                  <span className="font-medium">تحویل فیزیکی</span>
                </div>
              </Link>
              <Link href="/activity" className="bg-white p-4 rounded-2xl shadow-sm hover:bg-slate-50 transition-colors cursor-pointer">
                <div className="flex flex-col items-center text-center">
                  <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mb-3">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                    </svg>
                  </div>
                  <span className="font-medium">گزارشات</span>
                </div>
              </Link>
            </div>
            
            {/* Recent transactions and Active orders */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-2xl shadow-sm">
                <div className="flex justify-between items-center mb-4">
                  <Link href="/activity" className="text-primary text-sm">مشاهده همه</Link>
                  <h2 className="text-lg font-semibold">معاملات اخیر</h2>
                </div>
                
                <div className="overflow-x-auto">
                  <table className="w-full text-right">
                    <thead>
                      <tr className="border-b">
                        <th className="text-right py-2 font-medium text-sm">تاریخ</th>
                        <th className="text-right py-2 font-medium text-sm">نوع</th>
                        <th className="text-left py-2 font-medium text-sm">مقدار</th>
                        <th className="text-left py-2 font-medium text-sm">قیمت</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentTransactions.map((tx) => (
                        <tr key={tx.id} className="border-b last:border-0 hover:bg-gray-50">
                          <td className="py-3">{tx.date}</td>
                          <td className="py-3">
                            <span className={`px-2 py-1 rounded-lg text-xs ${
                              tx.type === 'خرید' ? 'bg-green-100 text-green-800' :
                              tx.type === 'فروش' ? 'bg-red-100 text-red-800' :
                              'bg-blue-100 text-blue-800'
                            }`}>
                              {tx.type}
                            </span>
                          </td>
                          <td className="py-3 text-left">{tx.type === 'واریز' ? 
                            `${tx.amount.toLocaleString()} تومان` : 
                            `${tx.amount} گرم`}
                          </td>
                          <td className="py-3 text-left">{tx.price ? `${tx.price.toLocaleString()} تومان` : '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              
              <div className="bg-white p-6 rounded-2xl shadow-sm">
                <div className="flex justify-between items-center mb-4">
                  <Link href="/activity" className="text-primary text-sm">مشاهده همه</Link>
                  <h2 className="text-lg font-semibold">سفارشات فعال</h2>
  </div>
                
                {activeOrders.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-right">
                      <thead>
                        <tr className="border-b">
                          <th className="text-right py-2 font-medium text-sm">تاریخ</th>
                          <th className="text-right py-2 font-medium text-sm">نوع</th>
                          <th className="text-left py-2 font-medium text-sm">مقدار/قیمت</th>
                          <th className="text-left py-2 font-medium text-sm">وضعیت</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activeOrders.map((order) => (
                          <tr key={order.id} className="border-b last:border-0 hover:bg-gray-50">
                            <td className="py-3">{order.createdAt}</td>
                            <td className="py-3">
                              <span className={`px-2 py-1 rounded-lg text-xs ${
                                order.type.includes('خرید') ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                              }`}>
                                {order.type}
                              </span>
                            </td>
                            <td className="py-3 text-left">
                              <div>{order.amount} گرم</div>
                              <div className="text-sm text-gray-500">{order.price.toLocaleString()} تومان</div>
                            </td>
                            <td className="py-3 text-left">
                              <div className="flex items-center">
                                <span className="h-2 w-2 bg-blue-500 rounded-full mr-2"></span>
                                {order.status}
                              </div>
                              <div className="text-xs text-gray-500">{order.filled} تکمیل شده</div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-10 text-gray-500">
                    <p>هیچ سفارش فعالی وجود ندارد</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
          );
        }
