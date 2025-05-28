"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import { useSupabase } from "../../hooks/useSupabase";
import { formatNumber, cn } from "../../lib/utils";
import { OrdersService, type CreateOrderRequest, type Order, type OrderStatus } from "../../lib/services/orders";
import { WalletService } from "../../lib/services/wallet";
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
type Currency = "BTC" | "ETH" | "USDT" | "BNB" | "XAU" | "XAG";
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

// Mock exchange rates (in USD)
const MOCK_PRICES = {
  "BTC": 68450,
  "ETH": 3780,
  "USDT": 1,
  "BNB": 610,
  "XAU": 2400,
  "XAG": 29
};

// Price history mockup (for chart)
const generatePriceHistory = (basePrice: number, dataPoints: number = 24) => {
  const history = [];
  let currentPrice = basePrice;
  
  for (let i = 0; i < dataPoints; i++) {
    // Random price fluctuation between -2% and +2%
    const change = currentPrice * (Math.random() * 0.04 - 0.02);
    currentPrice += change;
    
    history.push({
      time: new Date(Date.now() - (dataPoints - i) * 3600000).toISOString(),
      price: currentPrice
    });
  }
  
  return history;
};

export default function TradingPage() {
  const router = useRouter();
  const { supabase } = useSupabase();
  
  // State variables
  const [selectedCurrency, setSelectedCurrency] = useState<Currency>("BTC");
  const [orderType, setOrderType] = useState<OrderType>("buy");
  const [amount, setAmount] = useState<string>("");
  const [price, setPrice] = useState<number>(MOCK_PRICES["BTC"]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [wallet, setWallet] = useState({
    usd_balance: 10000,
    btc_balance: 0.12,
    eth_balance: 2.5,
    usdt_balance: 5000,
    bnb_balance: 3.8,
    xau_balance: 0.05,
    xag_balance: 3.0
  });
  const [priceHistory, setPriceHistory] = useState(generatePriceHistory(MOCK_PRICES[selectedCurrency]));
  const [orderHistory, setOrderHistory] = useState<OrderHistoryItem[]>([
    {
      id: "order-1",
      type: "buy",
      currency: "BTC",
      amount: 0.05,
      price: 65200,
      total: 3260,
      status: "FILLED",
      created_at: new Date(Date.now() - 86400000).toISOString()
    },
    {
      id: "order-2",
      type: "sell",
      currency: "ETH",
      amount: 1.2,
      price: 3650,
      total: 4380,
      status: "FILLED",
      created_at: new Date(Date.now() - 172800000).toISOString()
    },
    {
      id: "order-3",
      type: "buy",
      currency: "BTC",
      amount: 0.02,
      price: 67800,
      total: 1356,
      status: "PENDING",
      created_at: new Date().toISOString()
    }
  ]);
  
  // Update price and history when currency changes
  useEffect(() => {
    setPrice(MOCK_PRICES[selectedCurrency]);
    setPriceHistory(generatePriceHistory(MOCK_PRICES[selectedCurrency]));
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
    if (orderType === "buy") {
      const maxAmount = wallet.usd_balance / price;
      setAmount(maxAmount.toFixed(8));
    } else if (orderType === "sell") {
      switch (selectedCurrency) {
        case "BTC":
          setAmount(wallet.btc_balance.toString());
          break;
        case "ETH":
          setAmount(wallet.eth_balance.toString());
          break;
        case "USDT":
          setAmount(wallet.usdt_balance.toString());
          break;
        case "BNB":
          setAmount(wallet.bnb_balance.toString());
          break;
        case "XAU":
          setAmount(wallet.xau_balance.toString());
          break;
        case "XAG":
          setAmount(wallet.xag_balance.toString());
          break;
      }
    }
  };
  
  // Refresh price
  const refreshPrice = async () => {
    setRefreshing(true);
    
    // Simulate API call delay
    setTimeout(() => {
      // Add some random price movement (-2% to +2%)
      const change = price * (Math.random() * 0.04 - 0.02);
      const newPrice = price + change;
      setPrice(newPrice);
      
      // Add new price point to history
      setPriceHistory([
        ...priceHistory.slice(1),
        {
          time: new Date().toISOString(),
          price: newPrice
        }
      ]);
      
      setRefreshing(false);
    }, 1000);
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
      if (orderType === "buy") {
        if (total > wallet.usd_balance) {
          throw new Error("موجودی دلار شما کافی نیست");
        }
      } else {
        // Check crypto balance based on selected currency
        let balance = 0;
        switch (selectedCurrency) {
          case "BTC":
            balance = wallet.btc_balance;
            break;
          case "ETH":
            balance = wallet.eth_balance;
            break;
          case "USDT":
            balance = wallet.usdt_balance;
            break;
          case "BNB":
            balance = wallet.bnb_balance;
            break;
          case "XAU":
            balance = wallet.xau_balance;
            break;
          case "XAG":
            balance = wallet.xag_balance;
            break;
        }
        
        if (numAmount > balance) {
          throw new Error(`موجودی ${selectedCurrency} شما کافی نیست`);
        }
      }
      
      // Map cryptocurrency to compatible asset type (XAU/XAG for now since that's what the API supports)
      // In a real implementation, we would need to expand the API to support these crypto assets
      const assetMap: Record<Currency, "XAU" | "XAG"> = {
        "BTC": "XAU", // temporarily map to XAU
        "ETH": "XAU", // temporarily map to XAU
        "USDT": "XAG", // temporarily map to XAG
        "BNB": "XAG",  // temporarily map to XAG
        "XAU": "XAU",
        "XAG": "XAG"
      };
      
      const orderRequest: CreateOrderRequest = {
        goldType: orderType === "buy" ? "DIGITAL" : "DIGITAL",
        side: orderType === "buy" ? "BUY" : "SELL",
        orderType: "MARKET",
        quantity: numAmount,
        price: price
      };
      
      // Create order using the OrdersService
      const createdOrder = await OrdersService.createOrder(orderRequest);
      
      // Update wallet
      // In a real implementation we would fetch the updated wallet balance
      // For now, we'll keep the mock wallet update
      const newWallet = { ...wallet };
      
      if (orderType === "buy") {
        newWallet.usd_balance -= total;
        
        switch (selectedCurrency) {
          case "BTC":
            newWallet.btc_balance += numAmount;
            break;
          case "ETH":
            newWallet.eth_balance += numAmount;
            break;
          case "USDT":
            newWallet.usdt_balance += numAmount;
            break;
          case "BNB":
            newWallet.bnb_balance += numAmount;
            break;
          case "XAU":
            newWallet.xau_balance += numAmount;
            break;
          case "XAG":
            newWallet.xag_balance += numAmount;
            break;
        }
      } else {
        newWallet.usd_balance += total;
        
        switch (selectedCurrency) {
          case "BTC":
            newWallet.btc_balance -= numAmount;
            break;
          case "ETH":
            newWallet.eth_balance -= numAmount;
            break;
          case "USDT":
            newWallet.usdt_balance -= numAmount;
            break;
          case "BNB":
            newWallet.bnb_balance -= numAmount;
            break;
          case "XAU":
            newWallet.xau_balance -= numAmount;
            break;
          case "XAG":
            newWallet.xag_balance -= numAmount;
            break;
        }
      }
      
      setWallet(newWallet);
      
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

  // Update other occurrences in the file, like the status checks in formatStatus function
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

  // Update the order history item filtering too
  const completedOrders = orderHistory.filter(order => order.status === "FILLED");
  const pendingOrders = orderHistory.filter(order => order.status === "PENDING");
  
  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-6xl mx-auto">
            <h1 className="text-3xl font-bold text-dark-500 mb-6">ترید ارزهای دیجیتال</h1>
            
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
                    {(["BTC", "ETH", "USDT", "BNB"] as Currency[]).map((currency) => (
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
                      {/* Simple SVG line chart */}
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
                        <path
                          d={priceHistory.map((point, i) => {
                            const x = (i / (priceHistory.length - 1)) * 100;
                            const max = Math.max(...priceHistory.map(p => p.price));
                            const min = Math.min(...priceHistory.map(p => p.price));
                            const range = max - min;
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
                          {orderType === "buy" ? `مقدار ${selectedCurrency} برای خرید` : `مقدار ${selectedCurrency} برای فروش`}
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
                          قیمت {selectedCurrency}
                        </label>
                        <div className="bg-gray-50 border border-gray-200 rounded-xl h-12 px-4 flex items-center">
                          <span className="text-dark-400">{price.toLocaleString()} دلار</span>
                        </div>
                      </div>
                      
                      {/* Total */}
                      <div className="mb-6">
                        <label className="block text-dark-500 mb-2">
                          مبلغ کل
                        </label>
                        <div className="bg-gray-50 border border-gray-200 rounded-xl h-12 px-4 flex items-center">
                          <span className="text-dark-400">{total.toLocaleString()} دلار</span>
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
                        disabled={loading}
                      >
                        {loading ? (
                          <span className="flex items-center justify-center">
                            <RefreshCw className="w-5 h-5 mr-2 animate-spin" />
                            در حال پردازش...
                          </span>
                        ) : (
                          <span>
                            {orderType === "buy" ? `خرید ${selectedCurrency}` : `فروش ${selectedCurrency}`}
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
                    <h2 className="font-bold text-lg">کیف پول دیجیتال</h2>
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                      <Wallet className="w-5 h-5 text-primary" />
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="flex justify-between items-center py-2 border-b border-gray-100">
                      <span className="text-dark-400">USD</span>
                      <span className="font-medium">{wallet.usd_balance.toLocaleString()} $</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-gray-100">
                      <span className="text-dark-400">BTC</span>
                      <span className="font-medium">{wallet.btc_balance.toFixed(8)}</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-gray-100">
                      <span className="text-dark-400">ETH</span>
                      <span className="font-medium">{wallet.eth_balance.toFixed(8)}</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-gray-100">
                      <span className="text-dark-400">USDT</span>
                      <span className="font-medium">{wallet.usdt_balance.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between items-center py-2">
                      <span className="text-dark-400">BNB</span>
                      <span className="font-medium">{wallet.bnb_balance.toFixed(8)}</span>
                    </div>
                  </div>
                </div>
                
                {/* Live Order Updates */}
                <LiveOrderUpdates className="mb-6" />
                
                {/* Order History */}
                <div className="bg-white rounded-2xl border border-gray-100 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-bold text-lg">تاریخچه سفارشات</h2>
                    <div className="w-10 h-10 rounded-xl bg-warning/10 flex items-center justify-center">
                      <History className="w-5 h-5 text-warning" />
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    {orderHistory.length === 0 ? (
                      <div className="text-center py-8 text-gray-500">
                        هنوز هیچ سفارشی ثبت نشده است.
                      </div>
                    ) : (
                      orderHistory.map((order) => (
                        <div key={order.id} className="p-4 rounded-lg border border-gray-100 hover:bg-gray-50">
                          <div className="flex justify-between mb-2">
                            <div className="flex items-center">
                              {order.type === "buy" ? (
                                <ArrowDown className="w-4 h-4 ml-1 text-success" />
                              ) : (
                                <ArrowUp className="w-4 h-4 ml-1 text-danger" />
                              )}
                              <span className={order.type === "buy" ? "text-success" : "text-danger"}>
                                {order.type === "buy" ? "خرید" : "فروش"}
                              </span>
                            </div>
                            <span className={`text-sm px-2 py-0.5 rounded ${
                              order.status === "FILLED" 
                                ? "bg-success/10 text-success" 
                                : order.status === "PENDING"
                                ? "bg-yellow-100 text-yellow-800"
                                : "bg-red-100 text-red-800"
                            }`}>
                              {formatStatus(order.status)}
                            </span>
                          </div>
                          
                          <div className="flex justify-between mb-1">
                            <span className="text-dark-300 text-sm">مقدار:</span>
                            <span className="font-medium">{order.amount} {order.currency}</span>
                          </div>
                          
                          <div className="flex justify-between mb-1">
                            <span className="text-dark-300 text-sm">قیمت:</span>
                            <span className="font-medium">{order.price.toLocaleString()} $</span>
                          </div>
                          
                          <div className="flex justify-between mb-3">
                            <span className="text-dark-300 text-sm">مبلغ کل:</span>
                            <span className="font-medium">{order.total.toLocaleString()} $</span>
                          </div>
                          
                          <div className="flex items-center text-dark-300 text-xs">
                            <Clock className="w-3 h-3 ml-1" />
                            <span>{formatDate(order.created_at)}</span>
                          </div>
                        </div>
                      ))
                    )}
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