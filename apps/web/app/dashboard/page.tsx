"use client";

import { useState, useEffect, useMemo } from "react";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import { ArrowUp, ArrowDown, TrendingUp, Wallet, Clock, ShoppingCart, CreditCard, PieChart, DollarSign, Package, Gift } from "lucide-react";
import { useSupabase } from "../../hooks/useSupabase";
import Link from "next/link";
import { Responsive, WidthProvider } from "react-grid-layout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';
import { MarketTrendsWidget } from "../../components/dashboard/widgets/MarketTrendsWidget";
import { NotificationsWidget } from "../../components/dashboard/widgets/NotificationsWidget";

const ResponsiveGridLayout = useMemo(() => WidthProvider(Responsive), []);

export default function DashboardPage() {
  const { getWallet, getCurrentGoldPrice } = useSupabase();
  const { toast } = useToast();
  const [walletData, setWalletData] = useState<any>(null);
  const [goldPrice, setGoldPrice] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [layouts, setLayouts] = useState(getInitialLayouts());
  const [isEditing, setIsEditing] = useState(false);
  const [settingsLoading, setSettingsLoading] = useState(true);

  // Mock recent transactions data
  const recentTransactions = [
    { id: 1, type: "buy", amount: 0.5, price: 25800000, date: "1402/02/15" },
    { id: 2, type: "deposit", amount: 50000000, price: null, date: "1402/02/10" },
    { id: 3, type: "withdraw", amount: 20000000, price: null, date: "1402/02/05" },
  ];

  useEffect(() => {
    setMounted(true);
    
    // First try to load layouts from server
    fetchDashboardSettings();
    
    // Also fetch user data
    fetchData();
  }, [getWallet, getCurrentGoldPrice]);

  const fetchDashboardSettings = async () => {
    try {
      setSettingsLoading(true);
      
      const response = await fetch('/api/dashboard/settings');
      const data = await response.json();
      
      if (data.widgetsConfig) {
        try {
          // If server returns settings, use them
          const serverLayouts = typeof data.widgetsConfig === 'string' 
            ? JSON.parse(data.widgetsConfig) 
            : data.widgetsConfig;
          
          setLayouts(serverLayouts);
        } catch (e) {
          console.error('Error parsing server layouts:', e);
          
          // Fallback to localStorage if server parsing fails
          const savedLocalLayouts = localStorage.getItem('userDashboardLayouts');
          if (savedLocalLayouts) {
            try {
              setLayouts(JSON.parse(savedLocalLayouts));
            } catch (e) {
              console.error('Failed to parse localStorage layouts', e);
            }
          }
        }
      } else {
        // If no server settings, try localStorage
        const savedLocalLayouts = localStorage.getItem('userDashboardLayouts');
        if (savedLocalLayouts) {
          try {
            setLayouts(JSON.parse(savedLocalLayouts));
          } catch (e) {
            console.error('Failed to parse localStorage layouts', e);
          }
        }
      }
    } catch (error) {
      console.error('Error fetching dashboard settings:', error);
      
      // Fallback to localStorage if server fetch fails
      const savedLocalLayouts = localStorage.getItem('userDashboardLayouts');
      if (savedLocalLayouts) {
        try {
          setLayouts(JSON.parse(savedLocalLayouts));
        } catch (e) {
          console.error('Failed to parse localStorage layouts', e);
        }
      }
    } finally {
      setSettingsLoading(false);
    }
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const wallet = await getWallet();
      const price = await getCurrentGoldPrice();
      
      setWalletData(wallet);
      setGoldPrice(price);
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
      toast({
        title: "Error",
        description: "Failed to load dashboard data",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLayoutChange = (currentLayout: any, allLayouts: any) => {
    if (!mounted) return;
    setLayouts(allLayouts);
    localStorage.setItem('userDashboardLayouts', JSON.stringify(allLayouts));
  };

  const handleSaveLayout = async () => {
    try {
      const response = await fetch('/api/dashboard/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ widgetsConfig: layouts })
      });
      
      if (!response.ok) {
        throw new Error(`Server responded with ${response.status}`);
      }
      
      setIsEditing(false);
      toast({
        title: "Success",
        description: "Dashboard layout saved successfully",
      });
    } catch (error) {
      console.error('Error saving dashboard layout:', error);
      toast({
        title: "Warning",
        description: "Failed to save dashboard layout to server, but it has been saved locally",
        variant: "destructive"
      });
      setIsEditing(false);
    }
  };

  const resetLayout = async () => {
    const defaultLayouts = getInitialLayouts();
    setLayouts(defaultLayouts);
    localStorage.removeItem('userDashboardLayouts');
    
    // Also reset on server
    try {
      await fetch('/api/dashboard/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ widgetsConfig: defaultLayouts })
      });
    } catch (err) {
      console.error('Error resetting server layout:', err);
    }
    
    toast({
      title: "Reset",
      description: "Dashboard layout has been reset to default",
    });
  };

  // Calculate gold value in Toman (IRT)
  const goldValueInIRT = walletData?.gold_balance && goldPrice 
    ? Math.round(walletData.gold_balance * goldPrice) 
    : 0;

  // Define widgets
  const widgets = {
    irtWallet: (
      <div key="irtWallet" className="h-full">
        <Card className="bg-white shadow rounded-lg h-full">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">موجودی ریالی</p>
                <p className="text-2xl font-semibold mt-1">
                  {walletData?.irt_balance 
                    ? (walletData.irt_balance / 10).toLocaleString() 
                    : "۱۲,۵۰۰,۰۰۰"} ریال
                </p>
              </div>
              <div className="h-12 w-12 bg-blue-100 rounded-full flex items-center justify-center">
                <Wallet className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    ),
    goldWallet: (
      <div key="goldWallet" className="h-full">
        <Card className="bg-white shadow rounded-lg h-full">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">موجودی طلا</p>
                <p className="text-2xl font-semibold mt-1">
                  {walletData?.gold_balance 
                    ? walletData.gold_balance.toLocaleString()
                    : "۲.۵۴۵"} گرم
                </p>
              </div>
              <div className="h-12 w-12 bg-yellow-100 rounded-full flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-yellow-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    ),
    goldChart: (
      <div key="goldChart" className="h-full">
        <MarketTrendsWidget />
      </div>
    ),
    activeOrders: (
      <div key="activeOrders" className="h-full">
        <Card className="bg-white shadow rounded-lg h-full">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">سفارشات فعال</p>
                <p className="text-2xl font-semibold mt-1">۳ سفارش</p>
              </div>
              <div className="h-12 w-12 bg-green-100 rounded-full flex items-center justify-center">
                <Package className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    ),
    rewards: (
      <div key="rewards" className="h-full">
        <Card className="bg-white shadow rounded-lg h-full">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">امتیازات</p>
                <p className="text-2xl font-semibold mt-1">۱,۲۳۴</p>
              </div>
              <div className="h-12 w-12 bg-purple-100 rounded-full flex items-center justify-center">
                <Gift className="h-6 w-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    ),
    notifications: (
      <div key="notifications" className="h-full">
        <NotificationsWidget />
      </div>
    ),
    quickActions: (
      <div key="quickActions" className="h-full">
        <Card className="bg-white shadow rounded-lg h-full">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">دسترسی سریع</CardTitle>
          </CardHeader>
          <CardContent>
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
          </CardContent>
        </Card>
      </div>
    ),
    recentTransactions: (
      <div key="recentTransactions" className="h-full">
        <Card className="bg-white shadow rounded-lg h-full overflow-hidden">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">تراکنش‌های اخیر</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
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
          </CardContent>
        </Card>
      </div>
    ),
  };

  const isLoadingComplete = mounted && !settingsLoading && !loading;

  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-6xl mx-auto">
            <div className="flex justify-between items-center mb-6">
              <h1 className="text-3xl font-bold text-dark-500">داشبورد</h1>
              <div className="space-x-2">
                {isEditing ? (
                  <>
                    <Button variant="outline" onClick={() => setIsEditing(false)}>
                      انصراف
                    </Button>
                    <Button variant="outline" onClick={resetLayout}>
                      بازنشانی چیدمان
                    </Button>
                    <Button onClick={handleSaveLayout}>
                      ذخیره چیدمان
                    </Button>
                  </>
                ) : (
                  <Button onClick={() => setIsEditing(true)}>
                    شخصی‌سازی داشبورد
                  </Button>
                )}
              </div>
            </div>
            
            {!isLoadingComplete ? (
              <div className="grid place-items-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
              </div>
            ) : (
              <ResponsiveGridLayout
                className="layout"
                layouts={layouts}
                breakpoints={{ lg: 1200, md: 996, sm: 768, xs: 480 }}
                cols={{ lg: 12, md: 8, sm: 6, xs: 4 }}
                rowHeight={100}
                isDraggable={isEditing}
                isResizable={isEditing}
                onLayoutChange={handleLayoutChange}
                margin={[16, 16]}
              >
                {widgets.irtWallet}
                {widgets.goldWallet}
                {widgets.goldChart}
                {widgets.activeOrders}
                {widgets.rewards}
                {widgets.notifications}
                {widgets.quickActions}
                {widgets.recentTransactions}
              </ResponsiveGridLayout>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function getInitialLayouts() {
  return {
    lg: [
      { i: 'irtWallet', x: 0, y: 0, w: 3, h: 1, minW: 2, minH: 1 },
      { i: 'goldWallet', x: 3, y: 0, w: 3, h: 1, minW: 2, minH: 1 },
      { i: 'activeOrders', x: 6, y: 0, w: 3, h: 1, minW: 2, minH: 1 },
      { i: 'rewards', x: 9, y: 0, w: 3, h: 1, minW: 2, minH: 1 },
      { i: 'goldChart', x: 0, y: 1, w: 5, h: 3, minW: 4, minH: 2 },
      { i: 'notifications', x: 5, y: 1, w: 7, h: 2, minW: 3, minH: 2 },
      { i: 'quickActions', x: 0, y: 4, w: 6, h: 2, minW: 4, minH: 2 },
      { i: 'recentTransactions', x: 6, y: 4, w: 6, h: 3, minW: 5, minH: 2 },
    ],
    md: [
      { i: 'irtWallet', x: 0, y: 0, w: 4, h: 1, minW: 2, minH: 1 },
      { i: 'goldWallet', x: 4, y: 0, w: 4, h: 1, minW: 2, minH: 1 },
      { i: 'activeOrders', x: 0, y: 1, w: 4, h: 1, minW: 2, minH: 1 },
      { i: 'rewards', x: 4, y: 1, w: 4, h: 1, minW: 2, minH: 1 },
      { i: 'goldChart', x: 0, y: 2, w: 8, h: 3, minW: 4, minH: 2 },
      { i: 'quickActions', x: 0, y: 5, w: 8, h: 2, minW: 4, minH: 2 },
      { i: 'recentTransactions', x: 0, y: 7, w: 8, h: 3, minW: 4, minH: 2 },
    ],
    sm: [
      { i: 'irtWallet', x: 0, y: 0, w: 3, h: 1, minW: 2, minH: 1 },
      { i: 'goldWallet', x: 3, y: 0, w: 3, h: 1, minW: 2, minH: 1 },
      { i: 'activeOrders', x: 0, y: 1, w: 3, h: 1, minW: 2, minH: 1 },
      { i: 'rewards', x: 3, y: 1, w: 3, h: 1, minW: 2, minH: 1 },
      { i: 'quickActions', x: 0, y: 2, w: 6, h: 2, minW: 3, minH: 2 },
      { i: 'recentTransactions', x: 0, y: 4, w: 6, h: 3, minW: 3, minH: 2 },
    ],
    xs: [
      { i: 'irtWallet', x: 0, y: 0, w: 2, h: 1, minW: 2, minH: 1 },
      { i: 'goldWallet', x: 2, y: 0, w: 2, h: 1, minW: 2, minH: 1 },
      { i: 'activeOrders', x: 0, y: 1, w: 2, h: 1, minW: 2, minH: 1 },
      { i: 'rewards', x: 2, y: 1, w: 2, h: 1, minW: 2, minH: 1 },
      { i: 'quickActions', x: 0, y: 2, w: 4, h: 2, minW: 2, minH: 2 },
      { i: 'recentTransactions', x: 0, y: 4, w: 4, h: 3, minW: 2, minH: 2 },
    ]
  };
} 