"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
// import { useAuth } from "../../hooks/useAuth";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import { 
  CreditCard, 
  BarChart4, 
  Clock, 
  Users, 
  Wallet, 
  LineChart, 
  ShieldCheck, 
  BanknoteIcon, 
  TrendingUp,
  ArrowRight
} from "lucide-react";

// Mock auth hook while we wait for the Auth0 integration
const useAuth = () => {
  return {
    user: { name: 'کاربر نمونه', email: 'user@example.com' },
    isLoading: false,
    isAuthenticated: true
  };
};

// Module status component
const ModuleStatus = ({ 
  title, 
  icon: Icon, 
  href, 
  status = "active", 
  description 
}: { 
  title: string; 
  icon: any; 
  href: string; 
  status?: "active" | "coming-soon" | "beta"; 
  description: string;
}) => {
  const router = useRouter();
  
  return (
    <div 
      className={`
        bg-white rounded-lg shadow-sm p-6 border-r-4
        ${status === "active" ? "border-primary" : 
          status === "beta" ? "border-amber-500" : "border-gray-300"}
        ${status === "active" ? "cursor-pointer hover:shadow-md" : "opacity-80"}
        transition-all
      `}
      onClick={() => status === "active" && router.push(href)}
    >
      <div className="flex items-center mb-4">
        <div className={`
          w-12 h-12 rounded-full flex items-center justify-center
          ${status === "active" ? "bg-primary-50 text-primary" : 
            status === "beta" ? "bg-amber-50 text-amber-500" : "bg-gray-100 text-gray-400"}
        `}>
          <Icon size={24} />
        </div>
        <div className="mr-4">
          <h3 className="text-lg font-semibold">{title}</h3>
          <div className="flex items-center">
            {status === "active" ? (
              <div className="flex items-center text-xs text-green-600">
                <span className="w-2 h-2 bg-green-600 rounded-full ml-1"></span>
                فعال
              </div>
            ) : status === "beta" ? (
              <div className="flex items-center text-xs text-amber-600">
                <span className="w-2 h-2 bg-amber-500 rounded-full ml-1"></span>
                بتا
              </div>
            ) : (
              <div className="flex items-center text-xs text-gray-500">
                <span className="w-2 h-2 bg-gray-400 rounded-full ml-1"></span>
                به زودی
              </div>
            )}
          </div>
        </div>
      </div>
      <p className="text-sm text-gray-600 mb-4">{description}</p>
      {status === "active" && (
        <div className="flex justify-end">
          <div className="text-primary text-sm flex items-center">
            مشاهده
            <ArrowRight size={16} className="mr-1" />
          </div>
        </div>
      )}
    </div>
  );
};

export default function DashboardPage() {
  const { user, isLoading } = useAuth();
  
  // Modules configuration
  const modules = [
    {
      title: "کیف طلا",
      icon: Wallet,
      href: "/customer/wallet/gold",
      status: "active" as const,
      description: "مدیریت دارایی طلا، مشاهده موجودی و تاریخچه معاملات"
    },
    {
      title: "کارت‌های بانکی",
      icon: CreditCard,
      href: "/customer/cards",
      status: "active" as const,
      description: "مدیریت کارت‌های بانکی برای برداشت و واریز وجه"
    },
    {
      title: "خرید و فروش خودکار",
      icon: Clock,
      href: "/automatic-buysell",
      status: "active" as const,
      description: "تنظیم قوانین خرید و فروش خودکار بر اساس قیمت یا زمان"
    },
    {
      title: "احراز هویت دو مرحله‌ای",
      icon: ShieldCheck,
      href: "/security/mfa",
      status: "active" as const,
      description: "افزایش امنیت حساب با استفاده از تایید دو مرحله‌ای"
    },
    {
      title: "آمار و گزارشات",
      icon: BarChart4,
      href: "/analytics",
      status: "beta" as const,
      description: "مشاهده آمار مالی و گزارشات عملکرد پورتفولیو"
    },
    {
      title: "تاریخچه معاملات",
      icon: LineChart,
      href: "/activity",
      status: "beta" as const,
      description: "مشاهده تاریخچه کامل معاملات و تراکنش‌های مالی"
    },
    {
      title: "کیف پول ریالی",
      icon: BanknoteIcon,
      href: "/customer/wallet/rial",
      status: "coming-soon" as const,
      description: "مدیریت موجودی ریالی و انجام پرداخت‌های آنلاین"
    },
    {
      title: "معاملات ویژه",
      icon: TrendingUp,
      href: "/trading/special",
      status: "coming-soon" as const,
      description: "دسترسی به ابزارهای معاملاتی پیشرفته و تخفیف‌های ویژه"
    }
  ];
  
  return (
    <>
      <div className="flex flex-col min-h-screen bg-gray-100">
        <Navbar />
        
        <div className="flex flex-1">
          <Sidebar />
          
          <main className="flex-1 p-6">
            <div className="max-w-6xl mx-auto">
              <div className="mb-8">
                <h1 className="text-2xl font-bold mb-2">داشبورد</h1>
                <p className="text-gray-600">
                  {isLoading ? "در حال بارگذاری..." : user 
                    ? `خوش آمدید ${user.name || user.email}` 
                    : "به پلتفرم مبتنی بر بلاکچین خرید و فروش طلا خوش آمدید"
                  }
                </p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {modules.map((module) => (
                  <ModuleStatus
                    key={module.href}
                    title={module.title}
                    icon={module.icon}
                    href={module.href}
                    status={module.status}
                    description={module.description}
                  />
                ))}
              </div>
              
              <div className="mt-10 bg-white rounded-lg shadow-sm p-6">
                <h2 className="text-xl font-semibold mb-4">پیشرفت پروژه</h2>
                <div className="h-4 w-full bg-gray-200 rounded-full overflow-hidden mb-2">
                  <div className="h-full bg-primary rounded-full" style={{ width: '45%' }}></div>
                </div>
                <div className="flex justify-between text-sm text-gray-600">
                  <span>45% تکمیل شده</span>
                  <span>11 ماژول از 24 ماژول</span>
                </div>
                
                <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="border border-gray-200 rounded-lg p-4">
                    <h3 className="font-medium mb-3">ماژول‌های تکمیل شده</h3>
                    <ul className="space-y-2 text-sm">
                      <li className="flex items-center text-green-700">
                        <span className="w-2 h-2 bg-green-600 rounded-full ml-2"></span>
                        احراز هویت با استفاده از Auth0
                      </li>
                      <li className="flex items-center text-green-700">
                        <span className="w-2 h-2 bg-green-600 rounded-full ml-2"></span>
                        احراز هویت دو مرحله‌ای
                      </li>
                      <li className="flex items-center text-green-700">
                        <span className="w-2 h-2 bg-green-600 rounded-full ml-2"></span>
                        مدیریت کارت‌های بانکی
                      </li>
                      <li className="flex items-center text-green-700">
                        <span className="w-2 h-2 bg-green-600 rounded-full ml-2"></span>
                        کیف طلا و نمایش موجودی
                      </li>
                      <li className="flex items-center text-green-700">
                        <span className="w-2 h-2 bg-green-600 rounded-full ml-2"></span>
                        نمودار قیمت طلا
                      </li>
                    </ul>
                  </div>
                  
                  <div className="border border-gray-200 rounded-lg p-4">
                    <h3 className="font-medium mb-3">ماژول‌های در دست توسعه</h3>
                    <ul className="space-y-2 text-sm">
                      <li className="flex items-center text-amber-700">
                        <span className="w-2 h-2 bg-amber-500 rounded-full ml-2"></span>
                        پنل مدیریت ادمین
                      </li>
                      <li className="flex items-center text-amber-700">
                        <span className="w-2 h-2 bg-amber-500 rounded-full ml-2"></span>
                        سیستم انتقال وجه
                      </li>
                      <li className="flex items-center text-amber-700">
                        <span className="w-2 h-2 bg-amber-500 rounded-full ml-2"></span>
                        تاییدیه‌های تراکنش با بلاکچین
                      </li>
                      <li className="flex items-center text-amber-700">
                        <span className="w-2 h-2 bg-amber-500 rounded-full ml-2"></span>
                        کیف پول ریالی
                      </li>
                      <li className="flex items-center text-amber-700">
                        <span className="w-2 h-2 bg-amber-500 rounded-full ml-2"></span>
                        محدودیت نرخ درخواست‌ها (Rate Limiting)
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>
    </>
  );
} 