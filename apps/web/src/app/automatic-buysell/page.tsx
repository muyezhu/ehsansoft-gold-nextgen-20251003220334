"use client";

import { useState, useEffect } from "react";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
import { useRouter } from "next/navigation";
import { useSupabase } from "@/hooks/useSupabase";
import { AlertCircle, Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type BuyMethod = "price" | "amount";
type SellMethod = "price" | "amount";
type OperationType = "buy" | "sell";
type TimeType = "now" | "schedule";

// Mock current gold price - in real app would come from an API
const CURRENT_GOLD_PRICE = 3_750_000; // Toman per gram

const AutomaticBuySellPage = () => {
  const router = useRouter();
  const { supabase } = useSupabase();
  
  // Common states
  const [operationType, setOperationType] = useState<OperationType>("buy");
  const [timeType, setTimeType] = useState<TimeType>("now");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Buy form states
  const [buyMethod, setBuyMethod] = useState<BuyMethod>("price");
  const [buyPrice, setBuyPrice] = useState<string>("");
  const [buyAmount, setBuyAmount] = useState<string>("");
  const [buyWeight, setBuyWeight] = useState<string>("");
  
  // Sell form states
  const [sellMethod, setSellMethod] = useState<SellMethod>("price");
  const [sellPrice, setSellPrice] = useState<string>("");
  const [sellAmount, setSellAmount] = useState<string>("");
  const [sellWeight, setSellWeight] = useState<string>("");
  
  // Schedule states
  const [scheduleDate, setScheduleDate] = useState<string>("");
  const [scheduleTime, setScheduleTime] = useState<string>("");
  
  // Account balance - in real app would come from a database
  const [balance, setBalance] = useState<number>(10_000_000); // Toman
  const [goldBalance, setGoldBalance] = useState<number>(1.5); // Grams
  
  // Format number with commas as thousands separators
  const formatNumber = (value: string): string => {
    if (!value) return "";
    return value.replace(/\D/g, "").replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };
  
  // Parse formatted number to get the raw value
  const parseFormattedNumber = (value: string): number => {
    return parseInt(value.replace(/,/g, "")) || 0;
  };
  
  // Convert amount to weight based on current price
  const calculateWeight = (amount: string): string => {
    const parsedAmount = parseFormattedNumber(amount);
    if (!parsedAmount) return "";
    const weight = parsedAmount / CURRENT_GOLD_PRICE;
    return weight.toFixed(4);
  };
  
  // Convert weight to amount based on current price
  const calculateAmount = (weight: string): string => {
    const parsedWeight = parseFloat(weight);
    if (!parsedWeight) return "";
    const amount = parsedWeight * CURRENT_GOLD_PRICE;
    return formatNumber(amount.toFixed(0));
  };
  
  // Handle buy price input
  useEffect(() => {
    if (buyMethod === "price" && buyPrice) {
      const weight = calculateWeight(buyPrice);
      setBuyWeight(weight);
    }
  }, [buyPrice, buyMethod]);
  
  // Handle buy weight input
  useEffect(() => {
    if (buyMethod === "amount" && buyWeight) {
      const amount = calculateAmount(buyWeight);
      setBuyPrice(amount);
    }
  }, [buyWeight, buyMethod]);
  
  // Handle sell price input
  useEffect(() => {
    if (sellMethod === "price" && sellPrice) {
      const weight = calculateWeight(sellPrice);
      setSellWeight(weight);
    }
  }, [sellPrice, sellMethod]);
  
  // Handle sell weight input
  useEffect(() => {
    if (sellMethod === "amount" && sellWeight) {
      const amount = calculateAmount(sellWeight);
      setSellPrice(amount);
    }
  }, [sellWeight, sellMethod]);
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    
    try {
      // Validate inputs
      if (operationType === "buy") {
        const parsedAmount = parseFormattedNumber(buyPrice);
        if (parsedAmount <= 0) {
          throw new Error("لطفاً مبلغ خرید را وارد کنید");
        }
        
        if (parsedAmount > balance) {
          throw new Error("موجودی کیف پول شما کافی نیست");
        }
        
        const parsedWeight = parseFloat(buyWeight);
        if (parsedWeight <= 0) {
          throw new Error("مقدار طلا برای خرید نامعتبر است");
        }
      } else {
        // Sell validation
        const parsedWeight = parseFloat(sellWeight);
        if (parsedWeight <= 0) {
          throw new Error("لطفاً مقدار طلا برای فروش را وارد کنید");
        }
        
        if (parsedWeight > goldBalance) {
          throw new Error("موجودی طلای شما کافی نیست");
        }
      }
      
      if (timeType === "schedule") {
        if (!scheduleDate) {
          throw new Error("لطفاً تاریخ را انتخاب کنید");
        }
        
        if (!scheduleTime) {
          throw new Error("لطفاً زمان را انتخاب کنید");
        }
      }
      
      // In a real app, this would be a call to Supabase or another backend service
      // to create the order
      const { data, error: supabaseError } = await supabase
        .from("automatic_orders")
        .insert({
          user_id: "user-123", // In a real app, this would be the authenticated user's ID
          type: operationType,
          time_type: timeType,
          amount: operationType === "buy" 
            ? parseFormattedNumber(buyPrice) 
            : parseFormattedNumber(sellPrice),
          weight: operationType === "buy" ? parseFloat(buyWeight) : parseFloat(sellWeight),
          target_price: operationType === "buy" 
            ? (buyMethod === "price" ? null : parseFormattedNumber(buyPrice))
            : (sellMethod === "price" ? null : parseFormattedNumber(sellPrice)),
          scheduled_at: timeType === "schedule" 
            ? `${scheduleDate}T${scheduleTime}:00` 
            : null,
          status: timeType === "now" ? "completed" : "pending",
          created_at: new Date().toISOString(),
        })
        .select();
      
      if (supabaseError) {
        throw new Error(supabaseError.message);
      }
      
      // Update balances in a real app
      if (timeType === "now") {
        if (operationType === "buy") {
          setBalance(prev => prev - parseFormattedNumber(buyPrice));
          setGoldBalance(prev => prev + parseFloat(buyWeight));
        } else {
          setBalance(prev => prev + parseFormattedNumber(sellPrice));
          setGoldBalance(prev => prev - parseFloat(sellWeight));
        }
      }
      
      // Show success message
      setSuccess(true);
      
      // Reset form after 2 seconds
      setTimeout(() => {
        if (operationType === "buy") {
          setBuyPrice("");
          setBuyWeight("");
        } else {
          setSellPrice("");
          setSellWeight("");
        }
        
        setScheduleDate("");
        setScheduleTime("");
        setSuccess(false);
        
        // In a real app, this would redirect to a confirmation page or transactions list
      }, 2000);
      
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900">
      <Navbar />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 p-4 md:p-6">
          <div className="max-w-3xl mx-auto bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <h1 className="text-2xl font-bold text-center text-gray-900 dark:text-white mb-6">
              سیستم خرید و فروش خودکار طلا
            </h1>
            
            {/* Success message */}
            {success && (
              <div className="mb-4 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-md flex items-center gap-3 text-green-800 dark:text-green-300">
                <Check size={20} className="shrink-0" />
                <p>
                  {operationType === "buy" 
                    ? (timeType === "now" 
                      ? "خرید طلا با موفقیت انجام شد" 
                      : "سفارش خرید خودکار با موفقیت ثبت شد")
                    : (timeType === "now" 
                      ? "فروش طلا با موفقیت انجام شد" 
                      : "سفارش فروش خودکار با موفقیت ثبت شد")
                  }
                </p>
              </div>
            )}
            
            {/* Error message */}
            {error && (
              <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md flex items-center gap-3 text-red-800 dark:text-red-300">
                <AlertCircle size={20} className="shrink-0" />
                <p>{error}</p>
              </div>
            )}
            
            {/* Balance info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-md">
                <p className="text-sm text-gray-500 dark:text-gray-400">موجودی کیف پول</p>
                <p className="text-lg font-bold text-gray-900 dark:text-white">
                  {balance.toLocaleString()} تومان
                </p>
              </div>
              <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-md">
                <p className="text-sm text-gray-500 dark:text-gray-400">موجودی طلا</p>
                <p className="text-lg font-bold text-gray-900 dark:text-white">
                  {goldBalance.toFixed(4)} گرم
                </p>
              </div>
            </div>
            
            {/* Current gold price */}
            <div className="mb-6 p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-md">
              <p className="text-sm text-amber-700 dark:text-amber-300">قیمت فعلی طلا</p>
              <p className="text-xl font-bold text-amber-800 dark:text-amber-200">
                {CURRENT_GOLD_PRICE.toLocaleString()} تومان / گرم
              </p>
            </div>
            
            <form onSubmit={handleSubmit}>
              {/* Operation Type Selector */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  نوع عملیات
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => setOperationType("buy")}
                    className={cn(
                      "p-3 rounded-md text-center font-medium transition-colors",
                      operationType === "buy"
                        ? "bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 border-2 border-green-500"
                        : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-2 border-transparent"
                    )}
                  >
                    خرید طلا
                  </button>
                  <button
                    type="button"
                    onClick={() => setOperationType("sell")}
                    className={cn(
                      "p-3 rounded-md text-center font-medium transition-colors",
                      operationType === "sell"
                        ? "bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300 border-2 border-red-500"
                        : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-2 border-transparent"
                    )}
                  >
                    فروش طلا
                  </button>
                </div>
              </div>
              
              {/* Time Type Selector */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  زمان انجام
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => setTimeType("now")}
                    className={cn(
                      "p-3 rounded-md text-center font-medium transition-colors",
                      timeType === "now"
                        ? "bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 border-2 border-blue-500"
                        : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-2 border-transparent"
                    )}
                  >
                    انجام فوری
                  </button>
                  <button
                    type="button"
                    onClick={() => setTimeType("schedule")}
                    className={cn(
                      "p-3 rounded-md text-center font-medium transition-colors",
                      timeType === "schedule"
                        ? "bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-300 border-2 border-purple-500"
                        : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-2 border-transparent"
                    )}
                  >
                    زمانبندی
                  </button>
                </div>
              </div>
              
              {/* Buy Form */}
              {operationType === "buy" && (
                <div className="space-y-4">
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      نحوه خرید
                    </label>
                    <div className="grid grid-cols-2 gap-4">
                      <button
                        type="button"
                        onClick={() => setBuyMethod("price")}
                        className={cn(
                          "p-3 rounded-md text-center font-medium transition-colors",
                          buyMethod === "price"
                            ? "bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300 border-2 border-amber-500"
                            : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-2 border-transparent"
                        )}
                      >
                        براساس مبلغ
                      </button>
                      <button
                        type="button"
                        onClick={() => setBuyMethod("amount")}
                        className={cn(
                          "p-3 rounded-md text-center font-medium transition-colors",
                          buyMethod === "amount"
                            ? "bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300 border-2 border-amber-500"
                            : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-2 border-transparent"
                        )}
                      >
                        براساس وزن
                      </button>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      مبلغ (تومان)
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={buyPrice}
                        onChange={(e) => setBuyPrice(formatNumber(e.target.value))}
                        disabled={buyMethod === "amount"}
                        className={cn(
                          "w-full p-3 border rounded-md focus:ring-2 focus:ring-amber-500 focus:border-amber-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white",
                          buyMethod === "amount" ? "bg-gray-100 dark:bg-gray-800" : ""
                        )}
                        dir="ltr"
                      />
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400">
                        تومان
                      </span>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      وزن طلا (گرم)
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={buyWeight}
                        onChange={(e) => {
                          const value = e.target.value.replace(/[^\d.]/g, "");
                          setBuyWeight(value);
                        }}
                        disabled={buyMethod === "price"}
                        className={cn(
                          "w-full p-3 border rounded-md focus:ring-2 focus:ring-amber-500 focus:border-amber-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white",
                          buyMethod === "price" ? "bg-gray-100 dark:bg-gray-800" : ""
                        )}
                        dir="ltr"
                      />
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400">
                        گرم
                      </span>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Sell Form */}
              {operationType === "sell" && (
                <div className="space-y-4">
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      نحوه فروش
                    </label>
                    <div className="grid grid-cols-2 gap-4">
                      <button
                        type="button"
                        onClick={() => setSellMethod("price")}
                        className={cn(
                          "p-3 rounded-md text-center font-medium transition-colors",
                          sellMethod === "price"
                            ? "bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300 border-2 border-amber-500"
                            : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-2 border-transparent"
                        )}
                      >
                        براساس مبلغ
                      </button>
                      <button
                        type="button"
                        onClick={() => setSellMethod("amount")}
                        className={cn(
                          "p-3 rounded-md text-center font-medium transition-colors",
                          sellMethod === "amount"
                            ? "bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300 border-2 border-amber-500"
                            : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-2 border-transparent"
                        )}
                      >
                        براساس وزن
                      </button>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      مبلغ (تومان)
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={sellPrice}
                        onChange={(e) => setSellPrice(formatNumber(e.target.value))}
                        disabled={sellMethod === "amount"}
                        className={cn(
                          "w-full p-3 border rounded-md focus:ring-2 focus:ring-amber-500 focus:border-amber-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white",
                          sellMethod === "amount" ? "bg-gray-100 dark:bg-gray-800" : ""
                        )}
                        dir="ltr"
                      />
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400">
                        تومان
                      </span>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      وزن طلا (گرم)
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={sellWeight}
                        onChange={(e) => {
                          const value = e.target.value.replace(/[^\d.]/g, "");
                          setSellWeight(value);
                        }}
                        disabled={sellMethod === "price"}
                        className={cn(
                          "w-full p-3 border rounded-md focus:ring-2 focus:ring-amber-500 focus:border-amber-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white",
                          sellMethod === "price" ? "bg-gray-100 dark:bg-gray-800" : ""
                        )}
                        dir="ltr"
                      />
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400">
                        گرم
                      </span>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Schedule Fields */}
              {timeType === "schedule" && (
                <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      تاریخ
                    </label>
                    <input
                      type="date"
                      value={scheduleDate}
                      onChange={(e) => setScheduleDate(e.target.value)}
                      className="w-full p-3 border rounded-md focus:ring-2 focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                      dir="ltr"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      زمان
                    </label>
                    <input
                      type="time"
                      value={scheduleTime}
                      onChange={(e) => setScheduleTime(e.target.value)}
                      className="w-full p-3 border rounded-md focus:ring-2 focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                      dir="ltr"
                    />
                  </div>
                </div>
              )}
              
              {/* Submit Button */}
              <div className="mt-8">
                <button
                  type="submit"
                  disabled={loading}
                  className={cn(
                    "w-full p-3 rounded-md text-white font-medium transition-colors",
                    operationType === "buy"
                      ? "bg-green-600 hover:bg-green-700"
                      : "bg-red-600 hover:bg-red-700",
                    loading && "opacity-70 cursor-not-allowed"
                  )}
                >
                  {loading ? (
                    <div className="flex items-center justify-center">
                      <Loader2 size={20} className="animate-spin mr-2" />
                      <span>در حال پردازش...</span>
                    </div>
                  ) : (
                    <span>
                      {operationType === "buy"
                        ? (timeType === "now" ? "خرید طلا" : "ثبت سفارش خرید خودکار")
                        : (timeType === "now" ? "فروش طلا" : "ثبت سفارش فروش خودکار")
                      }
                    </span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
};

export default AutomaticBuySellPage; 