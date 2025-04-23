"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, ChevronDown, User, LogOut, Settings, HelpCircle } from "lucide-react";

export default function Navbar() {
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  return (
    <nav className="bg-white border-b border-gray-200 py-3 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between">
          {/* Logo & Brand */}
          <div className="flex items-center">
            <Link href="/" className="flex items-center">
              <span className="text-primary font-bold text-2xl ml-2">ملی گلد</span>
            </Link>
          </div>

          {/* Navigation Links */}
          <div className="hidden md:flex items-center space-x-6 space-x-reverse">
            <Link href="/dashboard" className="text-gray-700 hover:text-primary">
              داشبورد
            </Link>
            <Link href="/fast-buy" className="text-gray-700 hover:text-primary">
              خرید سریع
            </Link>
            <Link href="/trading" className="text-gray-700 hover:text-primary">
              معاملات
            </Link>
            <Link href="/wallet/gold" className="text-gray-700 hover:text-primary">
              کیف پول
            </Link>
          </div>

          {/* User Section */}
          <div className="flex items-center space-x-4 space-x-reverse">
            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2 rounded-full text-gray-600 hover:bg-gray-100"
              >
                <Bell className="w-6 h-6" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
              </button>
              
              {showNotifications && (
                <div className="absolute left-0 mt-2 w-80 bg-white rounded-lg shadow-lg py-2 z-10 border border-gray-200">
                  <div className="px-4 py-2 border-b border-gray-100">
                    <h3 className="font-medium text-gray-900">اعلان‌ها</h3>
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    <div className="px-4 py-3 hover:bg-gray-50 border-b border-gray-100">
                      <p className="text-sm text-gray-800">قیمت طلا به بالاترین حد خود در هفته اخیر رسید.</p>
                      <p className="text-xs text-gray-500 mt-1">۲ ساعت پیش</p>
                    </div>
                    <div className="px-4 py-3 hover:bg-gray-50">
                      <p className="text-sm text-gray-800">درخواست برداشت وجه شما با موفقیت انجام شد.</p>
                      <p className="text-xs text-gray-500 mt-1">دیروز</p>
                    </div>
                  </div>
                  <div className="px-4 py-2 border-t border-gray-100">
                    <Link href="/notifications" className="text-xs text-primary hover:underline">
                      مشاهده همه اعلان‌ها
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* User Menu */}
            <div className="relative">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center space-x-2 space-x-reverse focus:outline-none"
              >
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                  <User className="w-5 h-5 text-primary" />
                </div>
                <span className="text-sm font-medium hidden md:inline-block">کاربر ملی گلد</span>
                <ChevronDown className="w-4 h-4 text-gray-500" />
              </button>
              
              {showUserMenu && (
                <div className="absolute left-0 mt-2 w-48 bg-white rounded-lg shadow-lg py-2 z-10 border border-gray-200">
                  <Link href="/profile" className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center">
                    <User className="w-4 h-4 ml-2" />
                    پروفایل
                  </Link>
                  <Link href="/security" className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center">
                    <Settings className="w-4 h-4 ml-2" />
                    تنظیمات امنیتی
                  </Link>
                  <Link href="/help" className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center">
                    <HelpCircle className="w-4 h-4 ml-2" />
                    راهنما و پشتیبانی
                  </Link>
                  <hr className="my-1 border-gray-200" />
                  <button className="w-full text-right px-4 py-2 text-sm text-red-600 hover:bg-gray-100 flex items-center">
                    <LogOut className="w-4 h-4 ml-2" />
                    خروج
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
} 