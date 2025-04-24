"use client";

import React, { useState, useEffect, useMemo, memo } from 'react';
import { 
  ArrowUp, ArrowDown, ArrowRight, AlertCircle, Clock, 
  Wallet, Package, BarChart3, TrendingUp, ChevronDown, ChevronUp 
} from "lucide-react";
import Image from 'next/image';
import Link from 'next/link';
import { useAuth } from "../../../../hooks/useAuth";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, AreaChart, Area } from "recharts";
import Navbar from "../../../../components/Navbar";
import Sidebar from "../../../../components/Sidebar";
import axios from "axios";
import { API_BASE_URL, MOCK_GOLD_PRICE } from "../../../../lib/constants";
import { formatMoney, formatWeight } from "../../../../lib/utils";
import LivePriceUpdate from "./LivePriceUpdate";
import TransactionHistory from "./TransactionHistory";
import PriceExport from "./PriceExport";
// Comment out Auth0 import until it's properly installed
// import { useUser } from '@auth0/nextjs-auth0/client';
// Import tabs from local component instead
// import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../../../components/ui/tabs";

// Define proper types for our data
export interface PriceData {
  date: string;
  price: number;
}

interface Transaction {
  id: string;
  type: "buy" | "sell";
  amount: number;
  weight: number;
  price: number;
  date: string;
  status: "completed" | "pending" | "failed";
}

// Mock price history data
const mockPriceHistory: PriceData[] = [
  { date: "1402/01/01", price: 3650000 },
  { date: "1402/01/02", price: 3680000 },
  { date: "1402/01/03", price: 3720000 },
  { date: "1402/01/04", price: 3700000 },
  { date: "1402/01/05", price: 3690000 },
  { date: "1402/01/06", price: 3750000 },
  { date: "1402/01/07", price: 3720000 },
  { date: "1402/01/08", price: 3740000 },
  { date: "1402/01/09", price: 3780000 },
  { date: "1402/01/10", price: 3800000 },
  { date: "1402/01/11", price: 3830000 },
  { date: "1402/01/12", price: 3850000 },
  { date: "1402/01/13", price: 3870000 },
  { date: "1402/01/14", price: 3900000 },
  { date: "1402/01/15", price: 3920000 },
  { date: "1402/01/16", price: 3890000 },
  { date: "1402/01/17", price: 3910000 },
  { date: "1402/01/18", price: 3940000 },
  { date: "1402/01/19", price: 3970000 },
  { date: "1402/01/20", price: 3980000 },
  { date: "1402/01/21", price: 4000000 },
  { date: "1402/01/22", price: 4020000 },
  { date: "1402/01/23", price: 4050000 },
  { date: "1402/01/24", price: 4080000 },
  { date: "1402/01/25", price: 4100000 },
  { date: "1402/01/26", price: 4130000 },
  { date: "1402/01/27", price: 4170000 },
  { date: "1402/01/28", price: 4150000 },
  { date: "1402/01/29", price: 4180000 },
  { date: "1402/01/30", price: 4200000 },
];

// Mock transaction history data
const mockTransactions: Transaction[] = [
  {
    id: "TX123456",
    type: "buy",
    amount: 7500000,
    weight: 2,
    price: 3750000,
    date: "1402/01/30",
    status: "completed",
  },
  {
    id: "TX123457",
    type: "sell",
    amount: 3750000,
    weight: 1,
    price: 3750000,
    date: "1402/01/25",
    status: "completed",
  },
  {
    id: "TX123458",
    type: "buy",
    amount: 11250000,
    weight: 3,
    price: 3750000,
    date: "1402/01/20",
    status: "completed",
  },
  {
    id: "TX123459",
    type: "buy",
    amount: 3680000,
    weight: 1,
    price: 3680000,
    date: "1402/01/15",
    status: "completed",
  },
  {
    id: "TX123460",
    type: "sell",
    amount: 7300000,
    weight: 2,
    price: 3650000,
    date: "1402/01/10",
    status: "completed",
  },
];

// Memoized custom tooltip for the price chart
const CustomTooltip = memo(({ active, payload, label }: {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: string;
}) => {
  if (active && payload && payload.length > 0 && payload[0] && payload[0].value !== undefined) {
    return (
      <div className="bg-white p-3 border border-gray-200 rounded-md shadow-sm">
        <p className="text-sm font-medium">{label}</p>
        <p className="text-sm text-primary">
          {formatMoney(payload[0].value)} <span className="text-gray-500">تومان</span>
        </p>
      </div>
    );
  }
  return null;
});

// Memoized Loading component
const LoadingState = memo(() => (
  <div className="bg-white border border-gray-200 rounded-lg p-8 text-center">
    <p className="text-gray-500">در حال بارگذاری...</p>
  </div>
));

// Memoized Unauthenticated component
const UnauthenticatedState = memo(() => (
  <div className="bg-white border border-gray-200 rounded-lg p-8 text-center">
    <p className="text-gray-700 mb-3">برای مشاهده کیف پول طلا، لطفاً وارد حساب کاربری خود شوید</p>
    <a 
      href="/login" 
      className="inline-block bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary-dark transition-colors"
    >
      ورود به حساب
    </a>
  </div>
));

// Memoized Error component
const ErrorState = memo(({ message }: { message: string }) => (
  <div className="bg-red-50 border border-red-200 rounded-lg p-4">
    <p className="text-red-700">{message}</p>
  </div>
));

// Memoized Balance Section component
const BalanceSection = memo(({ 
  loading, 
  error, 
  goldBalance 
}: { 
  loading: boolean, 
  error: string | null, 
  goldBalance: number | null 
}) => {
  return (
    <div>
      <h2 className="text-xl font-semibold mb-4">موجودی</h2>
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        {loading ? (
          <div className="text-center py-10">
            <p className="text-gray-500">در حال بارگذاری موجودی...</p>
          </div>
        ) : error ? (
          <ErrorState message={error} />
        ) : (
          <div className="space-y-8">
            <div>
              <h3 className="text-lg font-medium text-gray-700 mb-2">موجودی طلای شما</h3>
              <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                <div>
                  <p className="text-sm text-gray-600">وزن طلا</p>
                  <p className="text-2xl font-bold">{formatWeight(goldBalance || 0)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">ارزش تقریبی</p>
                  <p className="text-2xl font-bold text-primary">
                    {formatMoney((goldBalance || 0) * 3750000)}
                  </p>
                </div>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <a 
                href="/customer/trading" 
                className="flex items-center justify-center bg-primary text-white p-4 rounded-lg hover:bg-primary-dark transition-colors"
              >
                خرید و فروش طلا
              </a>
              <a 
                href="/customer/automatic-buysell" 
                className="flex items-center justify-center bg-white border border-primary text-primary p-4 rounded-lg hover:bg-gray-50 transition-colors"
              >
                خرید و فروش خودکار
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
});

// Memoized Chart Section component
const ChartSection = memo(({ 
  timeFrame, 
  setTimeFrame, 
  timeFrameData 
}: { 
  timeFrame: "1d" | "1w" | "1m" | "3m" | "6m" | "1y", 
  setTimeFrame: (timeframe: "1d" | "1w" | "1m" | "3m" | "6m" | "1y") => void,
  timeFrameData: PriceData[]
}) => {
  return (
    <div>
      <h2 className="text-xl font-semibold mb-4">نمودار قیمت</h2>
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-lg font-medium text-gray-700">نمودار قیمت طلا</h3>
          
          <div className="flex space-x-2 space-x-reverse">
            <button 
              className={`px-3 py-1 rounded-md text-sm ${timeFrame === "1d" ? "bg-primary text-white" : "bg-gray-100 hover:bg-gray-200"}`}
              onClick={() => setTimeFrame("1d")}
            >
              روز
            </button>
            <button 
              className={`px-3 py-1 rounded-md text-sm ${timeFrame === "1w" ? "bg-primary text-white" : "bg-gray-100 hover:bg-gray-200"}`}
              onClick={() => setTimeFrame("1w")}
            >
              هفته
            </button>
            <button 
              className={`px-3 py-1 rounded-md text-sm ${timeFrame === "1m" ? "bg-primary text-white" : "bg-gray-100 hover:bg-gray-200"}`}
              onClick={() => setTimeFrame("1m")}
            >
              ماه
            </button>
            <button 
              className={`px-3 py-1 rounded-md text-sm ${timeFrame === "3m" ? "bg-primary text-white" : "bg-gray-100 hover:bg-gray-200"}`}
              onClick={() => setTimeFrame("3m")}
            >
              ۳ ماه
            </button>
            <button 
              className={`px-3 py-1 rounded-md text-sm ${timeFrame === "6m" ? "bg-primary text-white" : "bg-gray-100 hover:bg-gray-200"}`}
              onClick={() => setTimeFrame("6m")}
            >
              ۶ ماه
            </button>
            <button 
              className={`px-3 py-1 rounded-md text-sm ${timeFrame === "1y" ? "bg-primary text-white" : "bg-gray-100 hover:bg-gray-200"}`}
              onClick={() => setTimeFrame("1y")}
            >
              سال
            </button>
          </div>
        </div>
        
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={timeFrameData}
              margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis 
                dataKey="date" 
                tick={{ fontSize: 12 }}
                tickFormatter={(value: string) => value ? value.split('/')[2] || "" : ""} 
              />
              <YAxis 
                width={80}
                tick={{ fontSize: 12 }}
                tickFormatter={(value: number) => `${(value / 1000000).toFixed(1)}M`}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="price"
                name="قیمت (تومان)"
                stroke="#8884d8"
                fill="rgba(136, 132, 216, 0.2)"
                strokeWidth={2}
                activeDot={{ r: 6 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
});

// Main component
function GoldWalletPage() {
  const { user, isLoading, getToken } = useAuth();
  const [goldBalance, setGoldBalance] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeFrame, setTimeFrame] = useState<"1d" | "1w" | "1m" | "3m" | "6m" | "1y">("1m");
  
  // Check if user is authenticated
  const isAuthenticated = !!user && !isLoading;
  
  // Fetch gold wallet data
  const fetchGoldWalletData = async () => {
    try {
      setLoading(true);
      
      // In a real implementation, fetch from API
      // const token = await getToken();
      // const response = await axios.get(`${API_BASE_URL}/wallet/gold`, {
      //   headers: { Authorization: `Bearer ${token}` }
      // });
      // setGoldBalance(response.data.balance);
      
      // For demo purposes, set mock data
      setTimeout(() => {
        setGoldBalance(5.725);
        setLoading(false);
      }, 1000);
    } catch (err) {
      console.error("Error fetching gold wallet data:", err);
      setError("خطا در دریافت اطلاعات کیف پول طلا");
      setLoading(false);
    }
  };
  
  // Fetch data on component mount
  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      fetchGoldWalletData();
    }
  }, [isAuthenticated, isLoading]);
  
  // Get the appropriate data based on the selected time frame
  const getTimeFrameData = useMemo(() => {
    switch (timeFrame) {
      case "1d":
        return mockPriceHistory.slice(-1);
      case "1w":
        return mockPriceHistory.slice(-7);
      case "1m":
        return mockPriceHistory.slice(-30);
      case "3m":
        return mockPriceHistory.slice(-90);
      case "6m":
        return mockPriceHistory;
      case "1y":
        return mockPriceHistory;
      default:
        return mockPriceHistory;
    }
  }, [timeFrame]);
  
  return (
    <div className="p-4 sm:p-6">
      <h1 className="text-2xl font-bold mb-6">کیف پول طلا</h1>
      
      {isLoading ? (
        <LoadingState />
      ) : !isAuthenticated ? (
        <UnauthenticatedState />
      ) : (
        <div className="space-y-6">
          {/* Live price update component */}
          <div className="bg-white border border-gray-200 rounded-lg p-4 sm:p-6">
            <LivePriceUpdate initialPrice={3750000} />
          </div>
          
          <div className="grid grid-cols-1 gap-6">
            {/* Balance section */}
            <BalanceSection 
              loading={loading} 
              error={error} 
              goldBalance={goldBalance} 
            />
            
            {/* History section */}
            <div>
              <h2 className="text-xl font-semibold mb-4">تاریخچه تراکنش‌ها</h2>
              <TransactionHistory initialTransactions={mockTransactions} />
            </div>
            
            {/* Chart section */}
            <ChartSection 
              timeFrame={timeFrame} 
              setTimeFrame={setTimeFrame} 
              timeFrameData={getTimeFrameData}
            />
            
            {/* Price Export Section */}
            <div>
              <PriceExport priceHistory={mockPriceHistory} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default memo(GoldWalletPage);
