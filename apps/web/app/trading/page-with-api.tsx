"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "../../components/Navbar";
import { Sidebar } from "../../components/Sidebar";
import { useSupabase } from "../../hooks/useSupabase";
import { formatNumber, cn } from "../../lib/utils";
import { 
  ArrowUp, 
  ArrowDown, 
  RefreshCw, 
  AlertCircle, 
  CheckCircle,
  Wallet,
  TrendingUp,
  CircleDollarSign,
  History,
  Clock,
  ChevronDown
} from "lucide-react";

// Import our API services
import { OrdersService, Order, OrderType, Asset } from "../../lib/services/orders";
import { PricesService, PriceData, PriceHistory } from "../../lib/services/prices";
import { WalletService, WalletDetails } from "../../lib/services/wallet";

// Available assets for trading
const AVAILABLE_ASSETS: Asset[] = ["XAU", "XAG"];

export default function TradingPageWithAPI() {
  const router = useRouter();
  const { supabase } = useSupabase();
  
  // State variables
  const [selectedAsset, setSelectedAsset] = useState<Asset>("XAU");
  const [orderType, setOrderType] = useState<OrderType>("buy");
  const [amount, setAmount] = useState<string>("");
  const [price, setPrice] = useState<number>(0);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [wallet, setWallet] = useState<WalletDetails | null>(null);
  const [priceHistory, setPriceHistory] = useState<PriceHistory[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState({
    wallet: true,
    prices: true,
    orders: true
  });

  // Fetch initial data
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        // Fetch wallet
        setIsLoading(prev => ({ ...prev, wallet: true }));
        const walletData = await WalletService.getWallet();
        setWallet(walletData);
        setIsLoading(prev => ({ ...prev, wallet: false }));
        
        // Fetch price
        setIsLoading(prev => ({ ...prev, prices: true }));
        const priceData = await PricesService.getCurrentPrice(selectedAsset);
        setPrice(priceData.price);
        
        // Fetch price history
        const historyData = await PricesService.getPriceHistory(selectedAsset, '24h');
        setPriceHistory(historyData);
        setIsLoading(prev => ({ ...prev, prices: false }));
        
        // Fetch orders
        setIsLoading(prev => ({ ...prev, orders: true }));
        const ordersData = await OrdersService.getOrders(1, 5);
        setOrders(ordersData.orders);
        setIsLoading(prev => ({ ...prev, orders: false }));
      } catch (err: any) {
        console.error('Error fetching initial data:', err);
        setError(err.message || 'خطا در دریافت اطلاعات');
      }
    };
    
    fetchInitialData();
    
    // Set up WebSocket connection for live price updates
    const ws = PricesService.connectToLiveUpdates((data) => {
      if (data.asset === selectedAsset) {
        setPrice(data.price);
      }
    });
    
    // Clean up WebSocket on unmount
    return () => {
      ws.close();
    };
  }, [selectedAsset]);
  
  // Calculate total when amount or price changes
  useEffect(() => {
    const numAmount = parseFloat(amount) || 0;
    setTotal(numAmount * price);
  }, [amount, price]);
  
  // Handle amount input change
  const handleAmountChange = (value: string) => {
    // Allow only numbers and up to 8 decimal places
    if (/^(\d+)?(\.\d{0,8})?$/.test(value) || value === "") {
      setAmount(value);
    }
  };
  
  // Handle max button click
  const handleMaxClick = useCallback(() => {
    if (!wallet) return;
    
    if (orderType === "buy") {
      // Find IRT balance
      const irtBalance = wallet.balances.find(b => b.currency === "IRT");
      if (irtBalance) {
        const maxAmount = irtBalance.amount / price;
        setAmount(maxAmount.toFixed(6));
      }
    } else if (orderType === "sell") {
      // Find asset balance
      const assetBalance = wallet.balances.find(b => b.currency === selectedAsset);
      if (assetBalance) {
        setAmount(assetBalance.amount.toFixed(6));
      }
    }
  }, [orderType, selectedAsset, wallet, price]);
  
  // Refresh price
  const refreshPrice = async () => {
    setRefreshing(true);
    
    try {
      const priceData = await PricesService.getCurrentPrice(selectedAsset);
      setPrice(priceData.price);
      
      // Fetch updated price history
      const historyData = await PricesService.getPriceHistory(selectedAsset, '24h');
      setPriceHistory(historyData);
    } catch (err: any) {
      setError(err.message || 'خطا در بروزرسانی قیمت');
    } finally {
      setRefreshing(false);
    }
  };
  
  // Handle order submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    
    try {
      const numAmount = parseFloat(amount);
      
      // Validate input
      if (!numAmount || numAmount <= 0) {
        throw new Error("لطفاً مقدار معتبر وارد کنید");
      }
      
      // Validate balance
      if (!wallet) {
        throw new Error("اطلاعات کیف پول در دسترس نیست");
      }
      
      if (orderType === "buy") {
        const irtBalance = wallet.balances.find(b => b.currency === "IRT");
        if (!irtBalance || irtBalance.amount < total) {
          throw new Error("موجودی ریال شما کافی نیست");
        }
      } else {
        const assetBalance = wallet.balances.find(b => b.currency === selectedAsset);
        if (!assetBalance || assetBalance.amount < numAmount) {
          throw new Error(`موجودی ${selectedAsset} شما کافی نیست`);
        }
      }
      
      // Create order
      const order = await OrdersService.createOrder({
        order_type: orderType,
        asset: selectedAsset,
        quantity: numAmount,
        // Only include price for sell orders, buy orders use market price
        price: orderType === "sell" ? price : undefined
      });
      
      // Update orders list
      setOrders([order, ...orders.slice(0, 4)]);
      
      // Refresh wallet
      const walletData = await WalletService.getWallet();
      setWallet(walletData);
      
      // Show success message
      const operationName = orderType === "buy" ? "خرید" : "فروش";
      const assetName = selectedAsset === "XAU" ? "طلا" : "نقره";
      setSuccess(`${operationName} ${numAmount} گرم ${assetName} با موفقیت انجام شد`);
      
      // Reset form
      setAmount("");
      
      // Hide success message after 3 seconds
      setTimeout(() => {
        setSuccess(null);
      }, 3000);
      
    } catch (err: any) {
      setError(err.message || "خطا در انجام تراکنش");
    } finally {
      setLoading(false);
    }
  };

  // Cancel an order
  const handleCancelOrder = async (orderId: string) => {
    try {
      await OrdersService.cancelOrder(orderId);
      
      // Update orders list
      const updatedOrders = orders.map(order => 
        order.order_id === orderId 
          ? { ...order, status: 'cancelled' as const } 
          : order
      );
      setOrders(updatedOrders);
      
      // Show success message
      setSuccess(`سفارش با موفقیت لغو شد`);
      
      // Hide success message after 3 seconds
      setTimeout(() => {
        setSuccess(null);
      }, 3000);
    } catch (err: any) {
      setError(err.message || "خطا در لغو سفارش");
    }
  };
  
  // Format date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("fa-IR", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }).format(date);
  };

  // Get balance for a specific currency
  const getBalance = (currency: string): number => {
    if (!wallet) return 0;
    const balance = wallet.balances.find(b => b.currency === currency);
    return balance ? balance.amount : 0;
  };
  
  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-6xl mx-auto">
            <h1 className="text-3xl font-bold text-dark-500 mb-6">خرید و فروش طلا و نقره</h1>
            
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
              {/* Main Trading Form */}
              <div className="lg:col-span-2">
                <div className="bg-white rounded-2xl border border-gray-100 p-6 mb-6">
                  {/* Asset Selector */}
                  <div className="flex gap-2 mb-6">
                    {AVAILABLE_ASSETS.map((asset) => (
                      <button
                        key={asset}
                        className={cn(
                          "py-2 px-4 rounded-lg font-medium",
                          selectedAsset === asset
                            ? "bg-primary text-white"
                            : "bg-gray-100 text-dark-400 hover:bg-gray-200"
                        )}
                        onClick={() => setSelectedAsset(asset)}
                      >
                        {asset === "XAU" ? "طلا" : "نقره"}
                      </button>
                    ))}
                  </div>
                  
                  {/* Price Chart */}
                  <div className="mb-6">
                    <div className="flex justify-between items-center mb-4">
                      <h2 className="font-bold text-lg">
                        قیمت هر گرم {selectedAsset === "XAU" ? "طلا" : "نقره"}: {formatNumber(price)} ریال
                      </h2>
                      <button
                        className="bg-gray-100 p-2 rounded-lg hover:bg-gray-200"
                        onClick={refreshPrice}
                        disabled={refreshing}
                      >
                        <RefreshCw className={`w-5 h-5 ${refreshing ? "animate-spin" : ""}`} />
                      </button>
                    </div>
                    
                    <div className="h-64 w-full bg-gray-50 rounded-xl border border-gray-100 p-2">
                      {isLoading.prices ? (
                        <div className="flex items-center justify-center h-full">
                          <RefreshCw className="w-8 h-8 text-gray-400 animate-spin" />
                        </div>
                      ) : (
                        /* Simple SVG line chart */
                        <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
                          <path
                            d={priceHistory.map((point, i) => {
                              const x = (i / (priceHistory.length - 1)) * 100;
                              const max = Math.max(...priceHistory.map(p => p.price));
                              const min = Math.min(...priceHistory.map(p => p.price));
                              const range = max - min || 1; // Prevent division by zero
                              const y = 100 - ((point.price - min) / range) * 100;
                              return `${i === 0 ? "M" : "L"} ${x} ${y}`;
                            }).join(" ")}
                            stroke="#7C3AED"
                            strokeWidth="1.5"
                            fill="none"
                          />
                          <path
                            d={priceHistory.map((point, i) => {
                              const x = (i / (priceHistory.length - 1)) * 100;
                              const max = Math.max(...priceHistory.map(p => p.price));
                              const min = Math.min(...priceHistory.map(p => p.price));
                              const range = max - min || 1; // Prevent division by zero
                              const y = 100 - ((point.price - min) / range) * 100;
                              return `${i === 0 ? "M" : "L"} ${x} ${y}`;
                            }).join(" ") + ` L 100 100 L 0 100 Z`}
                            fill="url(#gradient)"
                            fillOpacity="0.2"
                          />
                          <defs>
                            <linearGradient id="gradient" x1="0%" y1="0%" x2="0%" y2="100%">
                              <stop offset="0%" stopColor="#7C3AED" stopOpacity="0.8" />
                              <stop offset="100%" stopColor="#7C3AED" stopOpacity="0" />
                            </linearGradient>
                          </defs>
                        </svg>
                      )}
                    </div>
                  </div>
                  
                  {/* Trading Form */}
                  <div>
                    {/* Tabs */}
                    <div className="flex bg-gray-100 rounded-xl p-1 mb-6">
                      <button
                        className={`flex-1 py-2 rounded-lg ${orderType === "buy" ? "bg-primary text-white" : "text-dark-400"}`}
                        onClick={() => setOrderType("buy")}
                      >
                        خرید
                      </button>
                      <button
                        className={`flex-1 py-2 rounded-lg ${orderType === "sell" ? "bg-primary text-white" : "text-dark-400"}`}
                        onClick={() => setOrderType("sell")}
                      >
                        فروش
                      </button>
                    </div>
                    
                    <form onSubmit={handleSubmit}>
                      {/* Amount Input */}
                      <div className="mb-4">
                        <label htmlFor="amount" className="block text-dark-500 mb-2">
                          {orderType === "buy" 
                            ? `مقدار ${selectedAsset === "XAU" ? "طلا" : "نقره"} برای خرید` 
                            : `مقدار ${selectedAsset === "XAU" ? "طلا" : "نقره"} برای فروش`}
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
                      </div>
                      
                      {/* Price */}
                      <div className="mb-4">
                        <label className="block text-dark-500 mb-2">
                          قیمت هر گرم {selectedAsset === "XAU" ? "طلا" : "نقره"}
                        </label>
                        <div className="bg-gray-50 border border-gray-200 rounded-xl h-12 px-4 flex items-center">
                          <span className="text-dark-400">{formatNumber(price)} ریال</span>
                        </div>
                      </div>
                      
                      {/* Total */}
                      <div className="mb-6">
                        <label className="block text-dark-500 mb-2">
                          مبلغ کل
                        </label>
                        <div className="bg-gray-50 border border-gray-200 rounded-xl h-12 px-4 flex items-center">
                          <span className="text-dark-400">{formatNumber(total)} ریال</span>
                        </div>
                      </div>
                      
                      {/* Submit Button */}
                      <button
                        type="submit"
                        className={`w-full py-3 rounded-xl font-medium ${
                          orderType === "buy" 
                            ? "bg-success hover:bg-success/90 text-white" 
                            : "bg-danger hover:bg-danger/90 text-white"
                        }`}
                        disabled={loading || isLoading.wallet}
                      >
                        {loading ? (
                          <span className="flex items-center justify-center">
                            <RefreshCw className="w-5 h-5 mr-2 animate-spin" />
                            در حال پردازش...
                          </span>
                        ) : (
                          <span>
                            {orderType === "buy" 
                              ? `خرید ${selectedAsset === "XAU" ? "طلا" : "نقره"}` 
                              : `فروش ${selectedAsset === "XAU" ? "طلا" : "نقره"}`}
                          </span>
                        )}
                      </button>
                    </form>
                  </div>
                </div>
              </div>
              
              {/* Wallet and History */}
              <div className="lg:col-span-1">
                {/* Wallet */}
                <div className="bg-white rounded-2xl border border-gray-100 p-6 mb-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-bold text-lg">کیف پول</h2>
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                      <Wallet className="w-5 h-5 text-primary" />
                    </div>
                  </div>
                  
                  {isLoading.wallet ? (
                    <div className="flex items-center justify-center py-8">
                      <RefreshCw className="w-6 h-6 text-gray-400 animate-spin" />
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {wallet?.balances.map((balance) => (
                        <div key={balance.currency} className="flex justify-between items-center py-2 border-b border-gray-100">
                          <span className="text-dark-400">
                            {balance.currency === "XAU" 
                              ? "طلا" 
                              : balance.currency === "XAG" 
                              ? "نقره" 
                              : balance.currency}
                          </span>
                          <span className="font-medium">
                            {balance.currency === "IRT" 
                              ? `${formatNumber(balance.amount)} ریال`
                              : `${balance.amount.toFixed(6)} گرم`}
                          </span>
                        </div>
                      ))}
                      <div className="flex justify-between items-center pt-2">
                        <span className="text-dark-400">ارزش کل</span>
                        <span className="font-medium text-primary">{formatNumber(wallet?.total_balance_irt || 0)} ریال</span>
                      </div>
                    </div>
                  )}
                </div>
                
                {/* Order History */}
                <div className="bg-white rounded-2xl border border-gray-100 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-bold text-lg">تاریخچه سفارشات</h2>
                    <div className="w-10 h-10 rounded-xl bg-warning/10 flex items-center justify-center">
                      <History className="w-5 h-5 text-warning" />
                    </div>
                  </div>
                  
                  {isLoading.orders ? (
                    <div className="flex items-center justify-center py-8">
                      <RefreshCw className="w-6 h-6 text-gray-400 animate-spin" />
                    </div>
                  ) : orders.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      هنوز هیچ سفارشی ثبت نشده است.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {orders.map((order) => (
                        <div key={order.order_id} className="p-4 rounded-lg border border-gray-100 hover:bg-gray-50">
                          <div className="flex justify-between mb-2">
                            <div className="flex items-center">
                              {order.order_type === "buy" ? (
                                <ArrowDown className="w-4 h-4 ml-1 text-success" />
                              ) : (
                                <ArrowUp className="w-4 h-4 ml-1 text-danger" />
                              )}
                              <span className={order.order_type === "buy" ? "text-success" : "text-danger"}>
                                {order.order_type === "buy" ? "خرید" : "فروش"}
                              </span>
                            </div>
                            <span className={`text-sm px-2 py-0.5 rounded ${
                              order.status === "completed" 
                                ? "bg-success/10 text-success" 
                                : order.status === "pending"
                                ? "bg-yellow-100 text-yellow-800"
                                : "bg-red-100 text-red-800"
                            }`}>
                              {order.status === "completed" 
                                ? "تکمیل شده" 
                                : order.status === "pending" 
                                ? "در انتظار"
                                : "لغو شده"
                              }
                            </span>
                          </div>
                          
                          <div className="flex justify-between mb-1">
                            <span className="text-dark-300 text-sm">مقدار:</span>
                            <span className="font-medium">
                              {order.quantity} {order.asset === "XAU" ? "گرم طلا" : "گرم نقره"}
                            </span>
                          </div>
                          
                          <div className="flex justify-between mb-1">
                            <span className="text-dark-300 text-sm">قیمت:</span>
                            <span className="font-medium">{formatNumber(order.price)} ریال</span>
                          </div>
                          
                          <div className="flex justify-between mb-3">
                            <span className="text-dark-300 text-sm">مبلغ کل:</span>
                            <span className="font-medium">{formatNumber(order.total_amount)} ریال</span>
                          </div>
                          
                          <div className="flex items-center justify-between">
                            <div className="flex items-center text-dark-300 text-xs">
                              <Clock className="w-3 h-3 ml-1" />
                              <span>{formatDate(order.created_at)}</span>
                            </div>
                            
                            {order.status === "pending" && (
                              <button 
                                onClick={() => handleCancelOrder(order.order_id)}
                                className="text-xs text-red-500 hover:text-red-700"
                              >
                                لغو سفارش
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                      
                      <button 
                        onClick={() => router.push('/customer/BuySell/list')}
                        className="w-full text-center py-2 text-primary hover:text-primary/80 text-sm"
                      >
                        مشاهده همه سفارشات
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 