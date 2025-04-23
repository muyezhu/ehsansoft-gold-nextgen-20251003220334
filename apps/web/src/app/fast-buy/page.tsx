"use client";

import { useState, useEffect } from "react";
import { Navbar } from "../../components/Navbar";
import { Sidebar } from "../../components/Sidebar";
import { useSupabase } from "../../hooks/useSupabase";
import { ArrowUp, ArrowDown, RefreshCw, CheckCircle, AlertCircle, HelpCircle, Wallet, Clock } from "lucide-react";
import Link from "next/link";

export default function FastBuyPage() {
  const { getWallet, getCurrentGoldPrice } = useSupabase();
  const [activeTab, setActiveTab] = useState<"buy" | "sell">("buy");
  const [amount, setAmount] = useState<string>("");
  const [walletData, setWalletData] = useState<any>(null);
  const [goldPrice, setGoldPrice] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Calculate values
  const amountNumber = parseFloat(amount.replace(/,/g, "") || "0");
  const totalValue = amountNumber * (goldPrice || 0);
  const fee = totalValue * 0.005; // 0.5% fee

  useEffect(() => {
    const fetchData = async () => {
      try {
        const wallet = await getWallet();
        const price = await getCurrentGoldPrice();
        
        setWalletData(wallet);
        setGoldPrice(price);
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();

    // Refresh gold price every 30 seconds
    const interval = setInterval(() => {
      refreshGoldPrice();
    }, 30000);

    return () => clearInterval(interval);
  }, [getWallet, getCurrentGoldPrice]);

  const refreshGoldPrice = async () => {
    setRefreshing(true);
    try {
      const price = await getCurrentGoldPrice();
      setGoldPrice(price);
    } catch (error) {
      console.error("Error refreshing gold price:", error);
    } finally {
      setRefreshing(false);
    }
  };

  const handleAmountChange = (value: string) => {
    // Remove commas and validate as number
    const cleanValue = value.replace(/,/g, "");
    if (cleanValue === "" || /^\d*\.?\d{0,3}$/.test(cleanValue)) {
      // Format with commas
      setAmount(cleanValue === "" ? "" : formatNumber(cleanValue));
    }
  };

  const formatNumber = (value: string) => {
    const parts = value.split(".");
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return parts.join(".");
  };

  const handleMaxClick = () => {
    if (activeTab === "buy" && walletData?.cash_balance && goldPrice) {
      // Max amount of gold that can be bought with available cash (minus fee)
      const maxGold = (walletData.cash_balance / (goldPrice * 1.005)).toFixed(3);
      setAmount(formatNumber(maxGold));
    } else if (activeTab === "sell" && walletData?.gold_balance) {
      // Max amount of gold that can be sold
      setAmount(formatNumber(walletData.gold_balance.toFixed(3)));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    
    // Validate amount
    if (!amountNumber || amountNumber <= 0) {
      setError("لطفاً مقدار معتبر وارد کنید");
      return;
    }
    
    // Validate sufficient balance
    if (activeTab === "buy" && totalValue > (walletData?.cash_balance || 0)) {
      setError("موجودی کیف پول شما کافی نیست");
      return;
    }
    
    if (activeTab === "sell" && amountNumber > (walletData?.gold_balance || 0)) {
      setError("موجودی طلای شما کافی نیست");
      return;
    }
    
    // Show confirmation modal
    setShowConfirmation(true);
  };

  const confirmTransaction = async () => {
    try {
      // API call would go here in a real implementation
      setLoading(true);
      
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Update local state to simulate transaction success
      if (activeTab === "buy") {
        setWalletData({
          ...walletData,
          cash_balance: walletData.cash_balance - totalValue - fee,
          gold_balance: walletData.gold_balance + amountNumber
        });
        
        setSuccess(`${amountNumber} گرم طلا با موفقیت خریداری شد`);
      } else {
        setWalletData({
          ...walletData,
          cash_balance: walletData.cash_balance + totalValue - fee,
          gold_balance: walletData.gold_balance - amountNumber
        });
        
        setSuccess(`${amountNumber} گرم طلا با موفقیت فروخته شد`);
      }
      
      // Reset form
      setAmount("");
      setShowConfirmation(false);
    } catch (error) {
      console.error("Error processing transaction:", error);
      setError("خطا در انجام تراکنش. لطفاً دوباره تلاش کنید");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-6xl mx-auto">
            <h1 className="text-3xl font-bold text-dark-500 mb-6">خرید و فروش سریع</h1>
            
            <div className="shadow-[0px_2px_12px_0px_#00000014] border-[3px] border-white rounded-2xl p-4 md:p-6 bg-white/45">
              {/* Success Message */}
              {success && (
                <div className="bg-success/10 border border-success/25 rounded-xl p-4 mb-6 flex items-center">
                  <CheckCircle className="text-success w-6 h-6 ml-3" />
                  <div>
                    <p className="font-bold text-dark-500">تراکنش موفق</p>
                    <p className="text-dark-300 text-sm">{success}</p>
                  </div>
                </div>
              )}
              
              {/* Error Message */}
              {error && (
                <div className="bg-red-100 border border-red-300 rounded-xl p-4 mb-6 flex items-center">
                  <AlertCircle className="text-red-500 w-6 h-6 ml-3" />
                  <div>
                    <p className="font-bold text-dark-500">خطا</p>
                    <p className="text-dark-300 text-sm">{error}</p>
                  </div>
                </div>
              )}
              
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Main Form */}
                <div className="lg:col-span-2">
                  <div className="bg-white rounded-2xl border border-gray-100 p-6">
                    {/* Tabs */}
                    <div className="flex bg-gray-100 rounded-xl p-1 mb-6">
                      <button
                        className={`flex-1 py-2 rounded-lg ${activeTab === "buy" ? "bg-primary text-white" : "text-dark-400"}`}
                        onClick={() => setActiveTab("buy")}
                      >
                        خرید طلا
                      </button>
                      <button
                        className={`flex-1 py-2 rounded-lg ${activeTab === "sell" ? "bg-primary text-white" : "text-dark-400"}`}
                        onClick={() => setActiveTab("sell")}
                      >
                        فروش طلا
                      </button>
                    </div>
                    
                    {/* Gold Price */}
                    <div className="flex justify-between items-center mb-6 p-4 rounded-xl bg-gray-50 border border-gray-100">
                      <div>
                        <p className="text-dark-300 text-sm mb-1">قیمت لحظه‌ای هر گرم طلا</p>
                        <p className="text-dark-500 font-bold text-xl">
                          {goldPrice ? goldPrice.toLocaleString() : "..."} تومان
                        </p>
                      </div>
                      <button 
                        className="bg-white border border-gray-200 p-2 rounded-lg hover:bg-gray-50 transition"
                        onClick={refreshGoldPrice}
                        disabled={refreshing}
                      >
                        <RefreshCw className={`w-5 h-5 text-dark-400 ${refreshing ? "animate-spin" : ""}`} />
                      </button>
                    </div>
                    
                    <form onSubmit={handleSubmit}>
                      {/* Amount Input */}
                      <div className="mb-6">
                        <label htmlFor="amount" className="block text-dark-500 mb-2">
                          {activeTab === "buy" ? "مقدار طلا برای خرید (گرم)" : "مقدار طلا برای فروش (گرم)"}
                        </label>
                        <div className="relative">
                          <input
                            type="text"
                            id="amount"
                            className="bg-white w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none text-dark-400"
                            placeholder="مقدار را وارد کنید"
                            value={amount}
                            onChange={(e) => handleAmountChange(e.target.value)}
                          />
                          <button
                            type="button"
                            className="absolute left-3 top-1/2 transform -translate-y-1/2 bg-gray-100 px-2 py-1 rounded text-sm text-dark-500 hover:bg-gray-200"
                            onClick={handleMaxClick}
                          >
                            حداکثر
                          </button>
                        </div>
                        <div className="mt-2 text-dark-300 text-sm flex justify-between">
                          <span>{activeTab === "buy" ? "حداقل خرید: 0.1 گرم" : "حداقل فروش: 0.1 گرم"}</span>
                          <span className="text-primary">
                            موجودی {activeTab === "buy" ? "کیف پول" : "طلا"}: {
                              activeTab === "buy" 
                                ? walletData?.cash_balance?.toLocaleString() + " تومان" 
                                : walletData?.gold_balance?.toFixed(3) + " گرم"
                            }
                          </span>
                        </div>
                      </div>
                      
                      {/* Summary */}
                      <div className="bg-gray-50 border border-gray-100 rounded-xl p-4 mb-6">
                        <div className="flex justify-between py-2">
                          <span className="text-dark-300">مبلغ کل:</span>
                          <span className="text-dark-500 font-bold">{totalValue.toLocaleString()} تومان</span>
                        </div>
                        <div className="flex justify-between py-2 border-b border-gray-200">
                          <div className="flex items-center">
                            <span className="text-dark-300">کارمزد تراکنش (0.5%):</span>
                            <HelpCircle className="w-4 h-4 text-dark-300 mr-1 cursor-help" />
                          </div>
                          <span className="text-dark-500">{fee.toLocaleString()} تومان</span>
                        </div>
                        <div className="flex justify-between py-2 mt-2">
                          <span className="text-dark-500 font-bold">
                            {activeTab === "buy" ? "مبلغ قابل پرداخت:" : "مبلغ قابل دریافت:"}
                          </span>
                          <span className="text-dark-500 font-bold">
                            {activeTab === "buy" 
                              ? (totalValue + fee).toLocaleString()
                              : (totalValue - fee).toLocaleString()
                            } تومان
                          </span>
                        </div>
                      </div>
                      
                      {/* Submit Button */}
                      <button
                        type="submit"
                        className={`w-full py-3 rounded-xl text-white font-bold ${
                          activeTab === "buy" ? "bg-success" : "bg-primary"
                        }`}
                        disabled={loading || !amountNumber || amountNumber <= 0}
                      >
                        {loading ? (
                          <span className="flex items-center justify-center">
                            <RefreshCw className="animate-spin mr-2 w-5 h-5" />
                            در حال پردازش...
                          </span>
                        ) : (
                          activeTab === "buy" ? "خرید طلا" : "فروش طلا"
                        )}
                      </button>
                    </form>
                  </div>
                </div>
                
                {/* Info Sidebar */}
                <div className="lg:col-span-1">
                  {/* Balances */}
                  <div className="bg-white rounded-2xl border border-gray-100 p-6 mb-6">
                    <h2 className="font-bold text-dark-500 mb-4">موجودی‌های شما</h2>
                    
                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-3 bg-success/10 rounded-xl">
                        <div className="flex items-center">
                          <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center ml-3">
                            <Wallet className="w-5 h-5 text-success" />
                          </div>
                          <div>
                            <p className="text-dark-400 text-sm">موجودی کیف پول</p>
                            <p className="font-bold text-dark-500">{walletData?.cash_balance?.toLocaleString() || "0"} تومان</p>
                          </div>
                        </div>
                        <Link href="/funds/increase" className="bg-white text-success px-3 py-1 rounded-lg text-sm">
                          افزایش
                        </Link>
                      </div>
                      
                      <div className="flex items-center justify-between p-3 bg-warning/10 rounded-xl">
                        <div className="flex items-center">
                          <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center ml-3">
                            <ArrowDown className="w-5 h-5 text-warning" />
                          </div>
                          <div>
                            <p className="text-dark-400 text-sm">موجودی طلا</p>
                            <p className="font-bold text-dark-500">{walletData?.gold_balance?.toFixed(3) || "0"} گرم</p>
                          </div>
                        </div>
                        <Link href="/wallet/gold" className="bg-white text-warning px-3 py-1 rounded-lg text-sm">
                          مشاهده
                        </Link>
                      </div>
                    </div>
                  </div>
                  
                  {/* Help Box */}
                  <div className="bg-white rounded-2xl border border-gray-100 p-6">
                    <h2 className="font-bold text-dark-500 mb-4">راهنمای {activeTab === "buy" ? "خرید" : "فروش"} طلا</h2>
                    
                    <div className="space-y-4">
                      <div className="flex items-start">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center ml-3 mt-0.5">
                          <span className="text-primary font-bold">۱</span>
                        </div>
                        <div>
                          <p className="text-dark-500 font-bold mb-1">مقدار را وارد کنید</p>
                          <p className="text-dark-300 text-sm">مقدار طلایی که قصد {activeTab === "buy" ? "خرید" : "فروش"} آن را دارید به گرم وارد کنید.</p>
                        </div>
                      </div>
                      
                      <div className="flex items-start">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center ml-3 mt-0.5">
                          <span className="text-primary font-bold">۲</span>
                        </div>
                        <div>
                          <p className="text-dark-500 font-bold mb-1">جزئیات تراکنش را بررسی کنید</p>
                          <p className="text-dark-300 text-sm">قیمت، کارمزد و مبلغ نهایی را با دقت بررسی کنید.</p>
                        </div>
                      </div>
                      
                      <div className="flex items-start">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center ml-3 mt-0.5">
                          <span className="text-primary font-bold">۳</span>
                        </div>
                        <div>
                          <p className="text-dark-500 font-bold mb-1">تایید تراکنش</p>
                          <p className="text-dark-300 text-sm">دکمه {activeTab === "buy" ? "خرید" : "فروش"} را بزنید و در پنجره تایید، تراکنش را تایید کنید.</p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="mt-6 flex items-center justify-center gap-2 p-3 bg-gray-50 rounded-xl">
                      <Clock className="w-5 h-5 text-dark-400" />
                      <span className="text-dark-400 text-sm">اعتبار قیمت: 2 دقیقه</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Confirmation Modal */}
      {showConfirmation && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full">
            <h2 className="text-xl font-bold text-dark-500 mb-4">تایید {activeTab === "buy" ? "خرید" : "فروش"} طلا</h2>
            
            <div className="bg-gray-50 rounded-xl p-4 mb-6">
              <div className="flex justify-between py-2">
                <span className="text-dark-300">مقدار طلا:</span>
                <span className="text-dark-500 font-bold">{amount} گرم</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-dark-300">قیمت هر گرم:</span>
                <span className="text-dark-500">{goldPrice?.toLocaleString()} تومان</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-dark-300">مبلغ کل:</span>
                <span className="text-dark-500">{totalValue.toLocaleString()} تومان</span>
              </div>
              <div className="flex justify-between py-2 border-b border-gray-200">
                <span className="text-dark-300">کارمزد (0.5%):</span>
                <span className="text-dark-500">{fee.toLocaleString()} تومان</span>
              </div>
              <div className="flex justify-between py-2 mt-2">
                <span className="text-dark-500 font-bold">
                  {activeTab === "buy" ? "مبلغ قابل پرداخت:" : "مبلغ قابل دریافت:"}
                </span>
                <span className="text-dark-500 font-bold">
                  {activeTab === "buy"
                    ? (totalValue + fee).toLocaleString()
                    : (totalValue - fee).toLocaleString()
                  } تومان
                </span>
              </div>
            </div>
            
            <div className="flex flex-col space-y-3">
              <button
                onClick={confirmTransaction}
                className={`w-full py-3 rounded-xl text-white font-bold ${
                  activeTab === "buy" ? "bg-success" : "bg-primary"
                }`}
                disabled={loading}
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <RefreshCw className="animate-spin mr-2 w-5 h-5" />
                    در حال پردازش...
                  </span>
                ) : (
                  `تایید ${activeTab === "buy" ? "خرید" : "فروش"} طلا`
                )}
              </button>
              
              <button
                onClick={() => setShowConfirmation(false)}
                className="w-full py-3 rounded-xl text-dark-500 font-bold bg-gray-100"
                disabled={loading}
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
} 