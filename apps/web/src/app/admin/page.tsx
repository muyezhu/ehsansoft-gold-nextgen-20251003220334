'use client';

import AdminLayout from '../../components/layout/AdminLayout';
import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { ShoppingBag, Users, CreditCard, TrendingUp } from 'lucide-react';

// Mock data - would be replaced with actual API calls
const mockStats = {
  totalUsers: 1248,
  pendingOrders: 24,
  todaysSales: 178500000, // in Toman
  activeUsers: 326,
};

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(mockStats);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Simulate API call
    const fetchStats = async () => {
      try {
        // In a real app, this would be an API call
        // const response = await fetch('/api/admin/stats');
        // const data = await response.json();
        // setStats(data);
        
        // Using mock data for now
        setTimeout(() => {
          setStats(mockStats);
          setIsLoading(false);
        }, 1000);
      } catch (error) {
        console.error('Error fetching stats:', error);
        setIsLoading(false);
      }
    };

    fetchStats();
  }, []);

  // Format for Persian/Farsi display
  const formatNumber = (value: number) => {
    return new Intl.NumberFormat('fa-IR').format(value);
  };

  return (
    <AdminLayout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold">پیشخوان مدیریت</h1>
        <p className="text-gray-500 mt-1">خلاصه وضعیت پلتفرم مدیریت ملی گلد</p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium bg-gray-200 h-4 w-24 rounded"></CardTitle>
                <div className="bg-gray-200 h-8 w-8 rounded"></div>
              </CardHeader>
              <CardContent>
                <div className="bg-gray-200 h-7 w-20 rounded"></div>
                <p className="text-xs text-gray-500 mt-2 bg-gray-200 h-3 w-32 rounded"></p>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">کاربران</CardTitle>
              <Users className="h-5 w-5 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatNumber(stats.totalUsers)}</div>
              <p className="text-xs text-gray-500 mt-1">کاربر ثبت شده</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">سفارشات در انتظار</CardTitle>
              <ShoppingBag className="h-5 w-5 text-orange-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatNumber(stats.pendingOrders)}</div>
              <p className="text-xs text-gray-500 mt-1">سفارش در انتظار تأیید</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">فروش امروز</CardTitle>
              <CreditCard className="h-5 w-5 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatNumber(stats.todaysSales)} تومان</div>
              <p className="text-xs text-gray-500 mt-1">ارزش معاملات امروز</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">کاربران فعال</CardTitle>
              <TrendingUp className="h-5 w-5 text-purple-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatNumber(stats.activeUsers)}</div>
              <p className="text-xs text-gray-500 mt-1">کاربر فعال در 24 ساعت گذشته</p>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        <Card>
          <CardHeader>
            <CardTitle>سفارشات اخیر</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-500">
              برای دیدن لیست کامل سفارشات به بخش "سفارشات" مراجعه کنید.
            </p>
            {/* Order list would go here */}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>تراکنش‌های اخیر</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-500">
              برای دیدن لیست کامل تراکنش‌ها به بخش "تراکنش‌ها" مراجعه کنید.
            </p>
            {/* Transaction list would go here */}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
} 