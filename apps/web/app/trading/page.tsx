"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import { formatNumber, cn } from "../../lib/utils";
import { OrdersService, type CreateOrderRequest, type Order, type OrderStatus, type OrdersResponse, type Asset } from "../../lib/services/orders";
import { useWalletBalance, useTransactionHistory } from "../../hooks/useWallet";
import { WalletBalance } from "../../lib/api/wallet";
import { PricesService, type PriceData, type PriceHistory } from "../../lib/services/prices";
import { LiveOrderUpdates } from "../../components/trading/LiveOrderUpdates";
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

// Types
type OrderType = "buy" | "sell";
type Currency = Asset; // Use the Asset type from OrdersService

type OrderHistoryItem = {
  id: string;
  type: OrderType;
  currency: Currency;
  amount: number;
  price: number;
  total: number;
  status: OrderStatus;
  created_at: string;
};

export default function TradingPage() {
  const router = useRouter();
  
  const { data: walletData, isLoading: walletLoading, refetch: refreshWallet } = useWalletBalance();
  
  // State variables
  const [selectedCurrency, setSelectedCurrency] = useState<Currency>("XAU");
  const [orderType, setOrderType] = useState<OrderType>("buy");
  const [amount, setAmount] = useState<string>("");
  const [price, setPrice] = useState<number>(0);
  const [priceData, setPriceData] = useState<PriceData | null>(null);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [loadingPrices, setLoadingPrices] = useState<boolean>(true);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [priceHistory, setPriceHistory] = useState<PriceHistory[]>([]);
  const [orderHistory, setOrderHistory] = useState<OrderHistoryItem[]>([]);
  
  // Fetch order history on initial load
  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const ordersResponse = await OrdersService.getOrders();
        
        // Transform orders to match the OrderHistoryItem format
        const transformedOrders = ordersResponse.orders.map((order) => ({
          id: order.order_id,
          // Determine order type based on order's side (which should be available in the API response)
          type: (order as any).side?.toLowerCase() === "buy" ? "buy" : "sell" as OrderType,
          currency: order.asset as Currency,
          amount: order.quantity,
          price: order.price,
          total: order.total_amount,
          status: order.status,
          created_at: order.created_at
        }));
        
        setOrderHistory(transformedOrders);
      } catch (err) {
        console.error("Error fetching orders:", err);
        // Keep the empty array in case of error
      }
    };
    
    fetchOrders();
  }, [selectedCurrency]);
  
  // Fetch price data when currency changes
  useEffect(() => {
    const fetchPriceData = async () => {
      setLoadingPrices(true);
      try {
        const data = await PricesService.getCurrentPrice(selectedCurrency);
        setPriceData(data);
        setPrice(data.price);
        
        // Also fetch price history
        const history = await PricesService.getPriceHistory(selectedCurrency, '24h');
        setPriceHistory(history);
      } catch (err) {
        console.error(`Error fetching ${selectedCurrency} price:`, err);
        setError(`Failed to load ${selectedCurrency} price data`);
      } finally {
        setLoadingPrices(false);
      }
    };
    
    fetchPriceData();
    
    // Set up WebSocket connection for real-time price updates
    const ws = PricesService.connectToLiveUpdates((data) => {
      if (data.asset === selectedCurrency) {
        setPriceData(data);
        setPrice(data.price);
      }
    });
    
    // Clean up WebSocket on unmount or when currency changes
    return () => {
      ws.close();
    };
  }, [selectedCurrency]);
  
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
  const handleMaxClick = () => {
    if (!walletData) return;
    
    if (orderType === "buy") {
      const maxAmount = walletData.fiatBalance / price;
      setAmount(maxAmount.toFixed(8));
    } else if (orderType === "sell") {
      switch (selectedCurrency) {
        case "XAU":
          setAmount(walletData.goldBalance.toString());
          break;
        case "XAG":
          // Silver not yet implemented in wallet
          setAmount("0");
          break;
      }
    }
  };
  
  // Refresh price
  const refreshPrice = async () => {
    setRefreshing(true);
    
    try {
      const data = await PricesService.getCurrentPrice(selectedCurrency);
      setPriceData(data);
      setPrice(data.price);
    } catch (err) {
      console.error(`Error refreshing ${selectedCurrency} price:`, err);
      setError(`Failed to refresh ${selectedCurrency} price`);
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
      if (!walletData) {
        throw new Error("Unable to access wallet data");
      }
      
      const numAmount = parseFloat(amount);
      
      // Validate input
      if (!numAmount || numAmount <= 0) {
        throw new Error("لطفاً مقدار معتبر وارد کنید");
      }
      
      // Validate balance
      if (orderType === "buy") {
        if (total > walletData.fiatBalance) {
          throw new Error("موجودی دلار شما کافی نیست");
        }
      } else {
        // Check balance based on selected currency
        let balance = 0;
        switch (selectedCurrency) {
          case "XAU":
            balance = walletData.goldBalance;
            break;
          case "XAG":
            balance = 0; // XAG not yet supported
            break;
        }
        
        if (numAmount > balance) {
          throw new Error(`موجودی ${selectedCurrency} شما کافی نیست`);
        }
      }
      
      const orderRequest: CreateOrderRequest = {
        goldType: "DIGITAL",
        side: orderType === "buy" ? "BUY" : "SELL",
        orderType: "MARKET",
        quantity: numAmount,
        price: price
      };
      
      // Create order using the OrdersService
      const createdOrder = await OrdersService.createOrder(orderRequest);
      
      // Refresh wallet data after order is created
      refreshWallet();
      
      // Add new order to history
      const newOrderHistoryItem: OrderHistoryItem = {
        id: createdOrder.order_id,
        type: orderType,
        currency: selectedCurrency,
        amount: numAmount,
        price,
        total,
        status: createdOrder.status,
        created_at: createdOrder.created_at
      };
      
      setOrderHistory([newOrderHistoryItem, ...orderHistory]);
      
      // Show success message
      setSuccess(`${orderType === "buy" ? "خرید" : "فروش"} ${numAmount} ${selectedCurrency} با موفقیت انجام شد`);
      
      // Reset form
      setAmount("");
      
      // Hide success message after 3 seconds
      setTimeout(() => {
        setSuccess(null);
      }, 3000);
      
    } catch (err: any) {
      setError(err.message || "خطا در انجام تراکنش");
      console.error("Order error:", err);
    } finally {
      setLoading(false);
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

  // Format status
  const formatStatus = (status: OrderStatus) => {
    switch (status) {
      case "PENDING":
        return "در انتظار";
      case "FILLED":
        return "انجام شده";
      case "PARTIALLY_FILLED":
        return "انجام شده جزئی";
      case "CANCELLED":
        return "لغو شده";
      case "REJECTED":
        return "رد شده";
      default:
        return status;
    }
  };

  // Filter orders by status
  const completedOrders = orderHistory.filter(order => order.status === "FILLED");
  const pendingOrders = orderHistory.filter(order => order.status === "PENDING");
  
  // Calculate wallet balance for display
  const getWalletBalance = (currency: Currency) => {
    if (!walletData) return 0;
    
    switch (currency) {
      case "XAU":
        return walletData.goldBalance;
      case "XAG":
        return 0; // XAG not yet implemented
      default:
        return 0;
    }
  };
  
  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-6xl mx-auto">
            <h1 className="text-3xl font-bold text-dark-500 mb-6">ترید طلا و نقره</h1>
            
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
                  {/* Currency Selector */}
                  <div className="flex gap-2 mb-6">
                    {(["XAU", "XAG"] as Currency[]).map((currency) => (
                      <button
                        key={currency}
                        className={cn(
                          "py-2 px-4 rounded-lg font-medium",
                          selectedCurrency === currency
                            ? "bg-primary text-white"
                            : "bg-gray-100 text-dark-400 hover:bg-gray-200"
                        )}
                        onClick={() => setSelectedCurrency(currency)}
                      >
                        {currency}
                      </button>
                    ))}
                  </div>
                  
                  {/* Price Chart */}
                  <div className="mb-6">
                    <div className="flex justify-between items-center mb-4">
                      <h2 className="font-bold text-lg">
                        {selectedCurrency}/USD: {price.toLocaleString()} $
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
                      {loadingPrices ? (
                        <div className="flex items-center justify-center h-full">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                        </div>
                      ) : priceHistory.length > 0 ? (
                        <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
                          <path
                            d={priceHistory.map((point, i) => {
                              const x = (i / (priceHistory.length - 1)) * 100;
                              const max = Math.max(...priceHistory.map(p => p.price));
                              const min = Math.min(...priceHistory.map(p => p.price));
                              const range = max - min;
                              const y = 100 - ((point.price - min) / range) * 100;
                              return `${i === 0 ? "M" : "L"} ${x} ${y}`;
                            }).join(" ")}
                            stroke="#7C3AED"
                            strokeWidth="1.5"
                            fill="none"
                          />
                        </svg>
                      ) : (
                        <div className="flex items-center justify-center h-full">
                          <p className="text-gray-400">No price data available</p>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  {/* Trading Form */}
                  <form onSubmit={handleSubmit}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                      {/* Order Type */}
                      <div>
                        <label className="block mb-2 text-sm text-dark-400">نوع سفارش</label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            className={cn(
                              "flex items-center justify-center gap-2 py-3 rounded-lg font-medium border",
                              orderType === "buy"
                                ? "bg-success/10 border-success/25 text-success"
                                : "bg-gray-100 border-gray-100 text-dark-400 hover:bg-gray-200"
                            )}
                            onClick={() => setOrderType("buy")}
                          >
                            <ArrowDown className="w-4 h-4" />
                            خرید
                          </button>
                          <button
                            type="button"
                            className={cn(
                              "flex items-center justify-center gap-2 py-3 rounded-lg font-medium border",
                              orderType === "sell"
                                ? "bg-red-100 border-red-200 text-red-600"
                                : "bg-gray-100 border-gray-100 text-dark-400 hover:bg-gray-200"
                            )}
                            onClick={() => setOrderType("sell")}
                          >
                            <ArrowUp className="w-4 h-4" />
                            فروش
                          </button>
                        </div>
                      </div>
                      
                      {/* Wallet Balance */}
                      <div>
                        <label className="block mb-2 text-sm text-dark-400">موجودی کیف پول</label>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="flex items-center justify-between bg-gray-100 rounded-lg p-3">
                            <div className="flex items-center gap-2">
                              <Wallet className="w-4 h-4 text-dark-300" />
                              <span className="text-dark-400">دلار</span>
                            </div>
                            <span className="font-medium text-dark-500">
                              {walletLoading ? "..." : walletData ? walletData.fiatBalance.toLocaleString() : "0"} $
                            </span>
                          </div>
                          <div className="flex items-center justify-between bg-gray-100 rounded-lg p-3">
                            <div className="flex items-center gap-2">
                              <Wallet className="w-4 h-4 text-dark-300" />
                              <span className="text-dark-400">{selectedCurrency}</span>
                            </div>
                            <span className="font-medium text-dark-500">
                              {walletLoading ? "..." : getWalletBalance(selectedCurrency).toLocaleString()}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    {/* Amount & Total */}
                    <div className="space-y-4 mb-6">
                      <div>
                        <div className="flex justify-between mb-2">
                          <label className="text-sm text-dark-400">مقدار {selectedCurrency}</label>
                          <button
                            type="button"
                            className="text-xs text-primary hover:text-primary-dark"
                            onClick={handleMaxClick}
                          >
                            حداکثر
                          </button>
                        </div>
                        <div className="relative">
                          <input
                            type="text"
                            value={amount}
                            onChange={(e) => handleAmountChange(e.target.value)}
                            className="w-full p-3 bg-gray-100 rounded-lg text-dark-500 font-medium focus:outline-none focus:ring-2 focus:ring-primary/25"
                            placeholder="0.00"
                          />
                          <span className="absolute inset-y-0 left-3 flex items-center text-dark-300">
                            {selectedCurrency}
                          </span>
                        </div>
                      </div>
                      
                      <div>
                        <label className="block mb-2 text-sm text-dark-400">مبلغ کل</label>
                        <div className="relative">
                          <input
                            type="text"
                            value={total.toLocaleString()}
                            readOnly
                            className="w-full p-3 bg-gray-100 rounded-lg text-dark-500 font-medium cursor-not-allowed"
                          />
                          <span className="absolute inset-y-0 left-3 flex items-center text-dark-300">$</span>
                        </div>
                      </div>
                    </div>
                    
                    {/* Submit Button */}
                    <button
                      type="submit"
                      className={cn(
                        "w-full py-4 rounded-xl font-bold text-white transition-colors focus:outline-none focus:ring-4 focus:ring-opacity-30",
                        orderType === "buy"
                          ? "bg-success hover:bg-success-dark focus:ring-success"
                          : "bg-red-500 hover:bg-red-600 focus:ring-red-500",
                        loading && "opacity-70 cursor-not-allowed"
                      )}
                      disabled={loading || !amount || !price}
                    >
                      {loading ? (
                        <div className="flex items-center justify-center">
                          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                          <span className="ml-2">در حال پردازش...</span>
                        </div>
                      ) : (
                        `${orderType === "buy" ? "خرید" : "فروش"} ${selectedCurrency}`
                      )}
                    </button>
                  </form>
                </div>
                
                {/* Live Orders */}
                <div className="bg-white rounded-2xl border border-gray-100 p-6">
                  <h2 className="text-xl font-bold text-dark-500 mb-6">سفارشات اخیر</h2>
                  
                  {/* Tabs */}
                  <div className="flex gap-4 border-b border-gray-100 mb-6">
                    <button className="text-primary border-b-2 border-primary pb-2 font-medium">همه</button>
                    <button className="text-dark-300 hover:text-dark-500 pb-2">در حال انجام ({pendingOrders.length})</button>
                    <button className="text-dark-300 hover:text-dark-500 pb-2">تکمیل شده ({completedOrders.length})</button>
                  </div>
                  
                  {/* Orders Table */}
                  <div className="overflow-x-auto">
                    <table className="min-w-full">
                      <thead>
                        <tr className="text-dark-300 text-sm">
                          <th className="text-right pb-4">نوع</th>
                          <th className="text-right pb-4">ارز</th>
                          <th className="text-right pb-4">مقدار</th>
                          <th className="text-right pb-4">قیمت</th>
                          <th className="text-right pb-4">کل</th>
                          <th className="text-right pb-4">وضعیت</th>
                          <th className="text-right pb-4">تاریخ</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orderHistory.length > 0 ? (
                          orderHistory.map((order) => (
                            <tr key={order.id} className="border-b border-gray-50 last:border-0">
                              <td className="py-4">
                                <span
                                  className={`inline-flex items-center gap-1 ${
                                    order.type === "buy" ? "text-success" : "text-red-500"
                                  }`}
                                >
                                  {order.type === "buy" ? <ArrowDown className="w-4 h-4" /> : <ArrowUp className="w-4 h-4" />}
                                  {order.type === "buy" ? "خرید" : "فروش"}
                                </span>
                              </td>
                              <td className="py-4 text-dark-500 font-medium">{order.currency}</td>
                              <td className="py-4 text-dark-500">{formatNumber(order.amount, 8)}</td>
                              <td className="py-4 text-dark-500">${formatNumber(order.price)}</td>
                              <td className="py-4 text-dark-500">${formatNumber(order.total)}</td>
                              <td className="py-4">
                                <span
                                  className={`px-2 py-1 rounded-full text-xs ${
                                    order.status === "FILLED"
                                      ? "bg-success/10 text-success"
                                      : order.status === "PENDING"
                                      ? "bg-yellow-100 text-yellow-800"
                                      : "bg-gray-100 text-gray-600"
                                  }`}
                                >
                                  {formatStatus(order.status)}
                                </span>
                              </td>
                              <td className="py-4 text-dark-300 text-sm">{formatDate(order.created_at)}</td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={7} className="py-8 text-center text-dark-300">
                              هیچ سفارشی یافت نشد
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
              
              {/* Side Widgets */}
              <div className="space-y-6">
                {/* Live Updates Widget */}
                <div className="bg-white rounded-2xl border border-gray-100 p-6">
                  <h2 className="text-lg font-bold text-dark-500 mb-4 flex items-center">
                    <History className="mr-2 w-5 h-5 text-primary" />
                    آپدیت های زنده قیمت
                  </h2>
                  
                  <LiveOrderUpdates />
                </div>
                
                {/* Market News */}
                <div className="bg-white rounded-2xl border border-gray-100 p-6">
                  <h2 className="text-lg font-bold text-dark-500 mb-4 flex items-center">
                    <TrendingUp className="mr-2 w-5 h-5 text-primary" />
                    اخبار بازار
                  </h2>
                  
                  <div className="space-y-4">
                    <div className="border-b border-gray-50 pb-4">
                      <div className="flex justify-between mb-1">
                        <h3 className="font-medium text-dark-500">افزایش قیمت طلا در بازار جهانی</h3>
                        <span className="text-dark-300 text-xs">۲ ساعت پیش</span>
                      </div>
                      <p className="text-dark-400 text-sm">قیمت طلا در بازارهای جهانی با افزایش ۲.۳ درصدی روبرو شد...</p>
                    </div>
                    
                    <div className="border-b border-gray-50 pb-4">
                      <div className="flex justify-between mb-1">
                        <h3 className="font-medium text-dark-500">پیش بینی نوسانات قیمت در هفته آینده</h3>
                        <span className="text-dark-300 text-xs">۵ ساعت پیش</span>
                      </div>
                      <p className="text-dark-400 text-sm">تحلیلگران پیش بینی می کنند که در هفته آینده...</p>
                    </div>
                    
                    <div>
                      <div className="flex justify-between mb-1">
                        <h3 className="font-medium text-dark-500">تأثیر سیاست های فدرال رزرو بر بازار طلا</h3>
                        <span className="text-dark-300 text-xs">دیروز</span>
                      </div>
                      <p className="text-dark-400 text-sm">با اعلام سیاست های جدید فدرال رزرو، بازار طلا واکنش...</p>
                    </div>
                  </div>
                </div>
                
                {/* Trading Guide */}
                <div className="bg-white rounded-2xl border border-gray-100 p-6">
                  <h2 className="text-lg font-bold text-dark-500 mb-4 flex items-center">
                    <CircleDollarSign className="mr-2 w-5 h-5 text-primary" />
                    راهنمای معاملات
                  </h2>
                  
                  <div className="space-y-3">
                    <div className="flex gap-3 items-start">
                      <div className="flex-shrink-0 bg-gray-100 rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold text-dark-500">۱</div>
                      <p className="text-dark-400 text-sm">ارز مورد نظر خود را انتخاب کنید (طلا یا نقره)</p>
                    </div>
                    
                    <div className="flex gap-3 items-start">
                      <div className="flex-shrink-0 bg-gray-100 rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold text-dark-500">۲</div>
                      <p className="text-dark-400 text-sm">نوع سفارش (خرید یا فروش) را مشخص کنید</p>
                    </div>
                    
                    <div className="flex gap-3 items-start">
                      <div className="flex-shrink-0 bg-gray-100 rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold text-dark-500">۳</div>
                      <p className="text-dark-400 text-sm">مقدار مورد نظر را وارد کنید (می توانید از دکمه حداکثر استفاده کنید)</p>
                    </div>
                    
                    <div className="flex gap-3 items-start">
                      <div className="flex-shrink-0 bg-gray-100 rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold text-dark-500">۴</div>
                      <p className="text-dark-400 text-sm">دکمه خرید یا فروش را بزنید و سفارش خود را ثبت کنید</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}