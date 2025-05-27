"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "../../components/Navbar";
import { Sidebar } from "../../components/Sidebar";
import { useSupabase } from "../../hooks/useSupabase";
import { formatNumber, cn } from "../../lib/utils";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useToast } from "@/components/ui/use-toast";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  ChevronDown,
  Loader2
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

// Types
type OrderType = "buy" | "sell";
type Currency = "BTC" | "ETH" | "USDT" | "BNB";
type OrderHistoryItem = {
  id: string;
  type: OrderType;
  currency: Currency;
  amount: number;
  price: number;
  total: number;
  status: "pending" | "completed" | "cancelled";
  created_at: string;
};

// Trading form schema with Zod
const tradingFormSchema = z.object({
  currency: z.enum(["BTC", "ETH", "USDT", "BNB"] as const),
  amount: z.string()
    .min(1, { message: "مقدار الزامی است" })
    .refine(val => /^(\d+)?(\.\d{0,8})?$/.test(val), {
      message: "فرمت مقدار نامعتبر است"
    })
    .refine(val => parseFloat(val) > 0, {
      message: "مقدار باید بزرگتر از صفر باشد"
    }),
  orderType: z.enum(["buy", "sell"] as const),
});

type TradingFormValues = z.infer<typeof tradingFormSchema>;

// Mock exchange rates (in USD)
const MOCK_PRICES = {
  "BTC": 68450,
  "ETH": 3780,
  "USDT": 1,
  "BNB": 610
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
      price: currentPrice,
      formattedTime: new Date(Date.now() - (dataPoints - i) * 3600000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    });
  }
  
  return history;
};

export default function TradingPage() {
  const router = useRouter();
  const { supabase } = useSupabase();
  const { toast } = useToast();
  
  // State variables
  const [price, setPrice] = useState<number>(MOCK_PRICES["BTC"]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [websocketConnected, setWebsocketConnected] = useState<boolean>(false);
  const [priceChangePercent, setPriceChangePercent] = useState<number>(0);
  const [wallet, setWallet] = useState({
    usd_balance: 10000,
    btc_balance: 0.12,
    eth_balance: 2.5,
    usdt_balance: 5000,
    bnb_balance: 3.8
  });
  const [priceHistory, setPriceHistory] = useState(generatePriceHistory(MOCK_PRICES["BTC"]));
  const [orderHistory, setOrderHistory] = useState<OrderHistoryItem[]>([
    {
      id: "order-1",
      type: "buy",
      currency: "BTC",
      amount: 0.05,
      price: 65200,
      total: 3260,
      status: "completed",
      created_at: new Date(Date.now() - 86400000).toISOString()
    },
    {
      id: "order-2",
      type: "sell",
      currency: "ETH",
      amount: 1.2,
      price: 3650,
      total: 4380,
      status: "completed",
      created_at: new Date(Date.now() - 172800000).toISOString()
    },
    {
      id: "order-3",
      type: "buy",
      currency: "BTC",
      amount: 0.02,
      price: 67800,
      total: 1356,
      status: "pending",
      created_at: new Date().toISOString()
    }
  ]);
  
  // Initialize form with react-hook-form and zod validation
  const form = useForm<TradingFormValues>({
    resolver: zodResolver(tradingFormSchema),
    defaultValues: {
      currency: "BTC",
      amount: "",
      orderType: "buy",
    },
  });
  
  // Watch form values
  const watchCurrency = form.watch("currency") as Currency;
  const watchOrderType = form.watch("orderType");
  const watchAmount = form.watch("amount");
  
  // Update price when currency changes
  useEffect(() => {
    setPrice(MOCK_PRICES[watchCurrency]);
    setPriceHistory(generatePriceHistory(MOCK_PRICES[watchCurrency]));
    
    // Calculate new price change percentage (simulate real data)
    const changePercent = (Math.random() * 6) - 3; // Random between -3% and +3%
    setPriceChangePercent(changePercent);
  }, [watchCurrency]);
  
  // Calculate total when amount or price changes
  useEffect(() => {
    const numAmount = parseFloat(watchAmount) || 0;
    setTotal(numAmount * price);
  }, [watchAmount, price]);
  
  // Simulate WebSocket connection for real-time price updates
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    const connectWebSocket = () => {
      console.log("Connecting to WebSocket for price updates...");
      
      // Simulate connection delay
      setTimeout(() => {
        setWebsocketConnected(true);
        toast({
          title: "اتصال به سرور موفقیت‌آمیز بود",
          description: "قیمت‌ها به صورت لحظه‌ای به‌روزرسانی می‌شوند",
        });
        
        // Start sending price updates periodically
        interval = setInterval(() => {
          // Simulate price change
          const change = price * (Math.random() * 0.004 - 0.002); // Smaller changes for more realism
          const newPrice = price + change;
          setPrice(newPrice);
          
          // Calculate percentage change
          const percentChange = (change / price) * 100;
          setPriceChangePercent(prev => prev + percentChange);
          
          // Add new price point to history
          setPriceHistory(prev => [
            ...prev.slice(1),
            {
              time: new Date().toISOString(),
              price: newPrice,
              formattedTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            }
          ]);
        }, 3000); // Update every 3 seconds
      }, 1500);
    };
    
    connectWebSocket();
    
    // Clean up on unmount
    return () => {
      if (interval) clearInterval(interval);
      console.log("Disconnecting from WebSocket...");
    };
  }, []);
  
  // Handle max button click
  const handleMaxClick = () => {
    if (watchOrderType === "buy") {
      const maxAmount = wallet.usd_balance / price;
      form.setValue("amount", maxAmount.toFixed(8), { shouldValidate: true });
    } else if (watchOrderType === "sell") {
      switch (watchCurrency) {
        case "BTC":
          form.setValue("amount", wallet.btc_balance.toString(), { shouldValidate: true });
          break;
        case "ETH":
          form.setValue("amount", wallet.eth_balance.toString(), { shouldValidate: true });
          break;
        case "USDT":
          form.setValue("amount", wallet.usdt_balance.toString(), { shouldValidate: true });
          break;
        case "BNB":
          form.setValue("amount", wallet.bnb_balance.toString(), { shouldValidate: true });
          break;
      }
    }
  };
  
  // Manual refresh price button handler
  const refreshPrice = async () => {
    setRefreshing(true);
    
    // Simulate API call delay
    setTimeout(() => {
      // Add some random price movement
      const change = price * (Math.random() * 0.02 - 0.01);
      const newPrice = price + change;
      setPrice(newPrice);
      
      // Calculate percentage change
      const percentChange = (change / price) * 100;
      setPriceChangePercent(prev => prev + percentChange);
      
      // Add new price point to history
      setPriceHistory(prev => [
        ...prev.slice(1),
        {
          time: new Date().toISOString(),
          price: newPrice,
          formattedTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
      
      toast({
        title: "قیمت به‌روز شد",
        description: `قیمت جدید ${formatNumber(newPrice)} دلار`,
      });
      
      setRefreshing(false);
    }, 1000);
  };
  
  // Handle order submission
  const onSubmit = async (values: TradingFormValues) => {
    setLoading(true);
    
    try {
      console.log("Submitting order:", values);
      
      // Get values
      const numAmount = parseFloat(values.amount);
      const orderType = values.orderType;
      const currency = values.currency;
      
      // Validate balance
      if (orderType === "buy") {
        if (total > wallet.usd_balance) {
          throw new Error("موجودی دلار شما کافی نیست");
        }
      } else if (orderType === "sell") {
        const currencyBalance = wallet[`${currency.toLowerCase()}_balance` as keyof typeof wallet] as number;
        if (numAmount > currencyBalance) {
          throw new Error(`موجودی ${currency} شما کافی نیست`);
        }
      }
      
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Update wallet (simulated)
      if (orderType === "buy") {
        setWallet(prev => ({
          ...prev,
          usd_balance: prev.usd_balance - total,
          [`${currency.toLowerCase()}_balance`]: prev[`${currency.toLowerCase()}_balance` as keyof typeof wallet] as number + numAmount
        }));
      } else {
        setWallet(prev => ({
          ...prev,
          usd_balance: prev.usd_balance + total,
          [`${currency.toLowerCase()}_balance`]: prev[`${currency.toLowerCase()}_balance` as keyof typeof wallet] as number - numAmount
        }));
      }
      
      // Add to order history
      const newOrder: OrderHistoryItem = {
        id: `order-${Date.now()}`,
        type: orderType,
        currency: currency,
        amount: numAmount,
        price: price,
        total: total,
        status: "pending",
        created_at: new Date().toISOString()
      };
      
      setOrderHistory(prev => [newOrder, ...prev]);
      
      // Show success message
      toast({
        title: "سفارش با موفقیت ثبت شد",
        description: `سفارش ${orderType === "buy" ? "خرید" : "فروش"} ${numAmount} ${currency} با قیمت ${formatNumber(price)} دلار`,
        variant: "default",
      });
      
      // Reset form
      form.reset({
        currency: currency,
        amount: "",
        orderType: orderType,
      });
      
    } catch (error: any) {
      console.error("Error submitting order:", error);
      
      toast({
        title: "خطا در ثبت سفارش",
        description: error.message || "خطایی در ثبت سفارش رخ داد. لطفاً دوباره تلاش کنید.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };
  
  // Format date to Persian format
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const options: Intl.DateTimeFormatOptions = { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    };
    return new Intl.DateTimeFormat('fa-IR', options).format(date);
  };
  
  // Get currency balance based on selected currency
  const getSelectedCurrencyBalance = () => {
    const balanceKey = `${watchCurrency.toLowerCase()}_balance` as keyof typeof wallet;
    return wallet[balanceKey] as number;
  };
  
  // Get price color based on change
  const getPriceChangeColor = () => {
    if (priceChangePercent > 0) return "text-green-500";
    if (priceChangePercent < 0) return "text-red-500";
    return "text-gray-500";
  };
  
  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-3xl font-bold text-dark-500">صرافی ارز دیجیتال</h1>
              
              {/* Connection status */}
              <div className="flex items-center space-x-4 space-x-reverse">
                <Badge variant={websocketConnected ? "success" : "destructive"} className="px-3 py-1">
                  {websocketConnected ? (
                    <>
                      <span className="inline-block w-2 h-2 rounded-full bg-green-500 mr-2"></span>
                      متصل به سرور
                    </>
                  ) : (
                    <>
                      <span className="inline-block w-2 h-2 rounded-full bg-red-500 mr-2"></span>
                      قطع اتصال
                    </>
                  )}
                </Badge>
              </div>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
              {/* Price Chart */}
              <div className="lg:col-span-2">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle>نمودار قیمت {watchCurrency}/USD</CardTitle>
                    <div className="flex items-center space-x-2 space-x-reverse">
                      <div className={`flex items-center ${getPriceChangeColor()}`}>
                        {priceChangePercent > 0 ? (
                          <ArrowUp className="h-4 w-4 mr-1" />
                        ) : priceChangePercent < 0 ? (
                          <ArrowDown className="h-4 w-4 mr-1" />
                        ) : null}
                        {Math.abs(priceChangePercent).toFixed(2)}%
                      </div>
                      <Button 
                        size="sm" 
                        variant="outline" 
                        onClick={refreshPrice} 
                        disabled={refreshing}
                      >
                        {refreshing ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <RefreshCw className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold mb-4">
                      {formatNumber(price)} دلار
                    </div>
                    
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={priceHistory}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} />
                          <XAxis 
                            dataKey="formattedTime" 
                            tickMargin={10}
                            axisLine={false}
                          />
                          <YAxis 
                            domain={['auto', 'auto']}
                            tickFormatter={(value) => `$${value.toLocaleString()}`}
                            axisLine={false}
                          />
                          <Tooltip 
                            formatter={(value) => [`$${Number(value).toLocaleString()}`, 'قیمت']}
                          />
                          <Line 
                            type="monotone" 
                            dataKey="price" 
                            stroke="#3B82F6" 
                            dot={false}
                            strokeWidth={2}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </div>
              
              {/* Wallet Summary */}
              <div>
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <Wallet className="h-5 w-5 mr-2" />
                      کیف پول شما
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="bg-blue-50 p-4 rounded-lg">
                      <div className="text-sm text-gray-500 mb-1">موجودی دلار</div>
                      <div className="text-2xl font-bold">${formatNumber(wallet.usd_balance)}</div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-gray-50 p-3 rounded-lg">
                        <div className="text-xs text-gray-500 mb-1">BTC</div>
                        <div className="font-semibold">{wallet.btc_balance}</div>
                        <div className="text-xs text-gray-500">${formatNumber(wallet.btc_balance * MOCK_PRICES.BTC)}</div>
                      </div>
                      <div className="bg-gray-50 p-3 rounded-lg">
                        <div className="text-xs text-gray-500 mb-1">ETH</div>
                        <div className="font-semibold">{wallet.eth_balance}</div>
                        <div className="text-xs text-gray-500">${formatNumber(wallet.eth_balance * MOCK_PRICES.ETH)}</div>
                      </div>
                      <div className="bg-gray-50 p-3 rounded-lg">
                        <div className="text-xs text-gray-500 mb-1">USDT</div>
                        <div className="font-semibold">{wallet.usdt_balance}</div>
                        <div className="text-xs text-gray-500">${formatNumber(wallet.usdt_balance * MOCK_PRICES.USDT)}</div>
                      </div>
                      <div className="bg-gray-50 p-3 rounded-lg">
                        <div className="text-xs text-gray-500 mb-1">BNB</div>
                        <div className="font-semibold">{wallet.bnb_balance}</div>
                        <div className="text-xs text-gray-500">${formatNumber(wallet.bnb_balance * MOCK_PRICES.BNB)}</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
            
            {/* Trading Form */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
              <div className="lg:col-span-2">
                <Card>
                  <CardHeader>
                    <CardTitle>معاملات</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Form {...form}>
                      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                        <Tabs 
                          defaultValue="buy" 
                          value={watchOrderType}
                          onValueChange={(value) => form.setValue("orderType", value as "buy" | "sell")}
                          className="w-full"
                        >
                          <TabsList className="grid w-full grid-cols-2">
                            <TabsTrigger value="buy" className="data-[state=active]:bg-green-500 data-[state=active]:text-white">خرید</TabsTrigger>
                            <TabsTrigger value="sell" className="data-[state=active]:bg-red-500 data-[state=active]:text-white">فروش</TabsTrigger>
                          </TabsList>
                          
                          <div className="mt-6 space-y-4">
                            <FormField
                              control={form.control}
                              name="currency"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>ارز</FormLabel>
                                  <Select 
                                    onValueChange={field.onChange} 
                                    defaultValue={field.value}
                                  >
                                    <FormControl>
                                      <SelectTrigger className="w-full">
                                        <SelectValue placeholder="انتخاب ارز" />
                                      </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                      <SelectItem value="BTC">بیت‌کوین (BTC)</SelectItem>
                                      <SelectItem value="ETH">اتریوم (ETH)</SelectItem>
                                      <SelectItem value="USDT">تتر (USDT)</SelectItem>
                                      <SelectItem value="BNB">بایننس کوین (BNB)</SelectItem>
                                    </SelectContent>
                                  </Select>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <FormField
                                control={form.control}
                                name="amount"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>مقدار ({watchCurrency})</FormLabel>
                                    <div className="relative">
                                      <FormControl>
                                        <Input 
                                          placeholder="0.00" 
                                          {...field} 
                                          className="pr-20" 
                                        />
                                      </FormControl>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="absolute left-3 top-1/2 transform -translate-y-1/2 bg-gray-100 px-2 py-1 rounded text-sm text-dark-500 hover:bg-gray-200"
                                        onClick={handleMaxClick}
                                      >
                                        حداکثر
                                      </Button>
                                    </div>
                                    <FormMessage />
                                    <p className="text-xs text-muted-foreground mt-1">
                                      موجودی: {getSelectedCurrencyBalance()} {watchCurrency}
                                    </p>
                                  </FormItem>
                                )}
                              />
                              
                              <div>
                                <FormLabel>قیمت (USD)</FormLabel>
                                <div className="relative">
                                  <Input 
                                    value={price.toFixed(2)} 
                                    disabled 
                                    className="bg-gray-50" 
                                  />
                                  <Badge 
                                    variant="outline"
                                    className={`absolute left-3 top-1/2 transform -translate-y-1/2 ${getPriceChangeColor()}`}
                                  >
                                    {priceChangePercent > 0 ? "+" : ""}{priceChangePercent.toFixed(2)}%
                                  </Badge>
                                </div>
                                <p className="text-xs text-muted-foreground mt-1">
                                  قیمت بازار بر اساس {watchCurrency}/USD
                                </p>
                              </div>
                            </div>
                            
                            <div>
                              <FormLabel>مجموع (USD)</FormLabel>
                              <Input 
                                value={total.toFixed(2)} 
                                disabled 
                                className="bg-gray-50" 
                              />
                              <p className="text-xs text-muted-foreground mt-1">
                                موجودی دلار: ${formatNumber(wallet.usd_balance)}
                              </p>
                            </div>
                            
                            <Button
                              type="submit"
                              className={watchOrderType === "buy" ? "bg-green-500 hover:bg-green-600 w-full" : "bg-red-500 hover:bg-red-600 w-full"}
                              disabled={loading || !form.formState.isValid}
                            >
                              {loading ? (
                                <>
                                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                  در حال پردازش...
                                </>
                              ) : watchOrderType === "buy" ? (
                                <>خرید {watchCurrency}</>
                              ) : (
                                <>فروش {watchCurrency}</>
                              )}
                            </Button>
                          </div>
                        </Tabs>
                      </form>
                    </Form>
                  </CardContent>
                </Card>
              </div>
              
              {/* Market Info */}
              <div>
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <TrendingUp className="h-5 w-5 mr-2" />
                      اطلاعات بازار
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-gray-50 p-3 rounded-lg">
                        <div className="text-xs text-gray-500 mb-1">حجم 24 ساعته</div>
                        <div className="font-bold">$17.5M</div>
                      </div>
                      <div className="bg-gray-50 p-3 rounded-lg">
                        <div className="text-xs text-gray-500 mb-1">تغییرات 24 ساعته</div>
                        <div className={`font-bold ${getPriceChangeColor()}`}>
                          {priceChangePercent > 0 ? "+" : ""}{(priceChangePercent * 1.5).toFixed(2)}%
                        </div>
                      </div>
                      <div className="bg-gray-50 p-3 rounded-lg">
                        <div className="text-xs text-gray-500 mb-1">کمترین قیمت 24h</div>
                        <div className="font-bold">${formatNumber(price * 0.95)}</div>
                      </div>
                      <div className="bg-gray-50 p-3 rounded-lg">
                        <div className="text-xs text-gray-500 mb-1">بیشترین قیمت 24h</div>
                        <div className="font-bold">${formatNumber(price * 1.05)}</div>
                      </div>
                    </div>
                    
                    <div>
                      <h3 className="text-sm font-semibold mb-3">سفارشات خرید</h3>
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">${formatNumber(price * 0.995)}</span>
                          <span className="font-medium">{(Math.random() * 3).toFixed(4)} {watchCurrency}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">${formatNumber(price * 0.99)}</span>
                          <span className="font-medium">{(Math.random() * 5).toFixed(4)} {watchCurrency}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">${formatNumber(price * 0.985)}</span>
                          <span className="font-medium">{(Math.random() * 10).toFixed(4)} {watchCurrency}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div>
                      <h3 className="text-sm font-semibold mb-3">سفارشات فروش</h3>
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">${formatNumber(price * 1.005)}</span>
                          <span className="font-medium">{(Math.random() * 3).toFixed(4)} {watchCurrency}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">${formatNumber(price * 1.01)}</span>
                          <span className="font-medium">{(Math.random() * 5).toFixed(4)} {watchCurrency}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">${formatNumber(price * 1.015)}</span>
                          <span className="font-medium">{(Math.random() * 10).toFixed(4)} {watchCurrency}</span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
            
            {/* Order History */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <History className="h-5 w-5 mr-2" />
                  تاریخچه معاملات
                </CardTitle>
              </CardHeader>
              <CardContent>
                {orderHistory.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    هنوز هیچ معامله‌ای انجام نداده‌اید
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-gray-200">
                          <th className="text-right py-3 font-medium text-gray-500">نوع</th>
                          <th className="text-right py-3 font-medium text-gray-500">ارز</th>
                          <th className="text-right py-3 font-medium text-gray-500">مقدار</th>
                          <th className="text-right py-3 font-medium text-gray-500">قیمت</th>
                          <th className="text-right py-3 font-medium text-gray-500">مجموع</th>
                          <th className="text-right py-3 font-medium text-gray-500">وضعیت</th>
                          <th className="text-right py-3 font-medium text-gray-500">زمان</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {orderHistory.map((order) => (
                          <tr key={order.id} className="hover:bg-gray-50">
                            <td className="py-3">
                              <Badge variant={order.type === "buy" ? "success" : "destructive"}>
                                {order.type === "buy" ? "خرید" : "فروش"}
                              </Badge>
                            </td>
                            <td className="py-3 font-medium">{order.currency}</td>
                            <td className="py-3">{order.amount}</td>
                            <td className="py-3">${formatNumber(order.price)}</td>
                            <td className="py-3">${formatNumber(order.total)}</td>
                            <td className="py-3">
                              <Badge variant={
                                order.status === "completed" ? "outline" : 
                                order.status === "pending" ? "secondary" : "destructive"
                              }>
                                {order.status === "completed" ? "تکمیل شده" : 
                                 order.status === "pending" ? "در حال پردازش" : "لغو شده"}
                              </Badge>
                            </td>
                            <td className="py-3 text-gray-500">
                              <div className="flex items-center">
                                <Clock className="h-3 w-3 mr-1" />
                                <span>{formatDate(order.created_at)}</span>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
} 