"use client";

import { useState, useEffect } from "react";
import Navbar from "../../../components/Navbar";
import Sidebar from "../../../components/Sidebar";
import { CreditCard, CheckCircle, AlertCircle, Loader2, ArrowDown, Filter, ChevronDown, Search } from "lucide-react";
import { useSupabase } from "../../../hooks/useSupabase";

// Example notification interface - adjust based on actual implementation
type Notification = {
  type: 'success' | 'error' | 'info';
  title: string;
  message: string;
  duration: number;
};

// Mock implementation - replace with actual notification system when available
const useNotifications = () => {
  const addNotification = (notification: Notification) => {
    console.log(`[${notification.type}] ${notification.title}: ${notification.message}`);
    // In a real implementation, this would show a toast notification
  };
  
  return { addNotification };
};

// Transaction type
type Transaction = {
  id: string;
  amount: number;
  created_at: string;
  status: 'completed' | 'pending' | 'failed';
  payment_method: string;
  description: string;
  tracking_code?: string;
};

// Payment method type
type PaymentMethod = {
  id: string;
  name: string;
  icon: React.ReactNode;
  description: string;
};

export default function DepositPage() {
  const { supabase } = useSupabase();
  const { addNotification } = useNotifications();
  const [amount, setAmount] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>("zarinpal");
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoadingTransactions, setIsLoadingTransactions] = useState(true);
  const [showAllTransactions, setShowAllTransactions] = useState(false);
  
  // Iranian payment methods
  const paymentMethods: PaymentMethod[] = [
    { 
      id: "zarinpal", 
      name: "زرین‌پال", 
      icon: <CreditCard className="w-5 h-5" />,
      description: "پرداخت امن از طریق درگاه زرین‌پال"
    },
    { 
      id: "sadad", 
      name: "سداد (بانک ملی)", 
      icon: <CreditCard className="w-5 h-5" />,
      description: "پرداخت مستقیم از طریق درگاه بانک ملی"
    },
    { 
      id: "mellat", 
      name: "به‌پرداخت (بانک ملت)", 
      icon: <CreditCard className="w-5 h-5" />,
      description: "پرداخت مستقیم از طریق درگاه بانک ملت"
    },
    { 
      id: "sep", 
      name: "سپ (بانک سامان)", 
      icon: <CreditCard className="w-5 h-5" />,
      description: "پرداخت مستقیم از طریق درگاه بانک سامان"
    },
    { 
      id: "idpay", 
      name: "آیدی پی", 
      icon: <CreditCard className="w-5 h-5" />,
      description: "پرداخت امن از طریق درگاه آیدی پی"
    }
  ];
  
  // Fetch transactions
  useEffect(() => {
    async function fetchTransactions() {
      setIsLoadingTransactions(true);
      
      try {
        // In a real implementation, fetch from Supabase
        // const { data, error } = await supabase
        //   .from('transactions')
        //   .select('*')
        //   .eq('type', 'deposit')
        //   .order('created_at', { ascending: false })
        //   .limit(10);
        
        // Mock data
        const mockTransactions: Transaction[] = [
          {
            id: "tx1",
            amount: 5000000,
            created_at: "2024-04-13T10:15:30Z",
            status: "completed",
            payment_method: "zarinpal",
            description: "افزایش موجودی کیف پول",
            tracking_code: "ZP123456789"
          },
          {
            id: "tx2",
            amount: 2000000,
            created_at: "2024-04-10T14:22:45Z",
            status: "completed",
            payment_method: "mellat",
            description: "افزایش موجودی کیف پول",
            tracking_code: "BEH987654321"
          },
          {
            id: "tx3",
            amount: 1000000,
            created_at: "2024-04-05T09:30:15Z",
            status: "completed",
            payment_method: "zarinpal",
            description: "افزایش موجودی کیف پول",
            tracking_code: "ZP567891234"
          },
          {
            id: "tx4",
            amount: 3000000,
            created_at: "2024-03-28T16:45:22Z",
            status: "completed",
            payment_method: "idpay",
            description: "افزایش موجودی کیف پول",
            tracking_code: "IDP543216789"
          },
          {
            id: "tx5",
            amount: 500000,
            created_at: "2024-03-20T11:10:05Z",
            status: "failed",
            payment_method: "sep",
            description: "افزایش موجودی کیف پول"
          }
        ];
        
        setTransactions(mockTransactions);
      } catch (err) {
        console.error("Error fetching transactions:", err);
      } finally {
        setIsLoadingTransactions(false);
      }
    }
    
    fetchTransactions();
  }, []);
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    
    try {
      // Get selected payment method
      const paymentMethod = paymentMethods.find(p => p.id === selectedPaymentMethod);
      
      // In a real implementation, redirect to a payment gateway
      addNotification({
        type: 'info',
        title: 'هدایت به درگاه پرداخت',
        message: `در حال اتصال به درگاه پرداخت ${paymentMethod?.name}...`,
        duration: 5000
      });
      
      // Simulate successful transaction
      setTimeout(() => {
        // Generate tracking code
        const trackingCode = paymentMethod?.id.toUpperCase() + Math.floor(Math.random() * 1000000).toString().padStart(9, '0');
        
        // Add new transaction to list
        const newTransaction: Transaction = {
          id: "tx" + Date.now().toString(),
          amount: parseInt(amount.replace(/,/g, '')),
          created_at: new Date().toISOString(),
          status: "completed",
          payment_method: selectedPaymentMethod,
          description: "افزایش موجودی کیف پول",
          tracking_code: trackingCode
        };
        
        setTransactions([newTransaction, ...transactions]);
        
        addNotification({
          type: 'success',
          title: 'پرداخت موفق',
          message: 'مبلغ مورد نظر با موفقیت به کیف پول شما افزوده شد.',
          duration: 5000
        });
        
        setIsSubmitting(false);
        setAmount("");
      }, 2000);
    } catch (err: any) {
      console.error('Error in handleSubmit:', err);
      setError(err.message || 'خطا در ثبت درخواست افزایش موجودی');
      
      addNotification({
        type: 'error',
        title: 'خطا',
        message: err.message || 'خطا در ثبت درخواست افزایش موجودی',
        duration: 8000
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Format number to Persian currency
  const formatCurrency = (amount: string | number) => {
    if (!amount) return "۰ تومان";
    if (typeof amount === 'string') {
      amount = Number(amount.replace(/,/g, ''));
    }
    return amount.toLocaleString('fa-IR') + " تومان";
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
  
  // Get status text and color
  const getStatusInfo = (status: string) => {
    switch (status) {
      case 'completed':
        return { text: 'تکمیل شده', color: 'text-green-600 bg-green-50' };
      case 'pending':
        return { text: 'در حال پردازش', color: 'text-orange-600 bg-orange-50' };
      case 'failed':
        return { text: 'ناموفق', color: 'text-red-600 bg-red-50' };
      default:
        return { text: 'نامشخص', color: 'text-gray-600 bg-gray-50' };
    }
  };
  
  // Get payment method name
  const getPaymentMethodName = (methodId: string) => {
    const method = paymentMethods.find(m => m.id === methodId);
    return method ? method.name : methodId;
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-6xl mx-auto">
            <h1 className="text-3xl font-bold text-dark-500 mb-6">افزایش موجودی کیف پول</h1>
            
            <div className="shadow-[0px_2px_12px_0px_#00000014] border-[3px] border-white rounded-2xl p-4 md:p-6 bg-white/45 mb-8">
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
                {/* Left Side - Form */}
                <div className="lg:col-span-2">
                  <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-100 p-6 space-y-6">
                    <div>
                      <label htmlFor="amount" className="block text-dark-500 mb-2">مبلغ افزایش موجودی (تومان)</label>
                      <input
                        type="text"
                        id="amount"
                        className="bg-white w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none text-dark-400"
                        placeholder="مبلغ را وارد کنید"
                        value={amount}
                        onChange={(e) => {
                          // Format number with commas
                          const value = e.target.value.replace(/[^\d]/g, '');
                          setAmount(value.replace(/\B(?=(\d{3})+(?!\d))/g, ','));
                        }}
                        required
                      />
                    </div>
                    
                    {/* Quick Amounts */}
                    <div>
                      <label className="block text-dark-500 mb-2">مبالغ پیشنهادی</label>
                      <div className="grid grid-cols-3 gap-2">
                        {[500000, 1000000, 2000000, 5000000, 10000000, 20000000].map((value) => (
                          <button
                            key={value}
                            type="button"
                            className="border border-gray-200 rounded-xl py-3 px-2 hover:bg-primary/5 transition-colors"
                            onClick={() => setAmount(value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','))}
                          >
                            {value.toLocaleString('fa-IR')} تومان
                          </button>
                        ))}
                      </div>
                    </div>
                    
                    {/* Payment Methods */}
                    <div>
                      <label className="block text-dark-500 mb-2">انتخاب درگاه پرداخت</label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                        {paymentMethods.map((method) => (
                          <div
                            key={method.id}
                            className={`border-2 rounded-xl p-4 cursor-pointer transition-colors ${
                              selectedPaymentMethod === method.id 
                                ? 'border-primary/30 bg-primary/5' 
                                : 'border-gray-200 hover:bg-gray-50'
                            }`}
                            onClick={() => setSelectedPaymentMethod(method.id)}
                          >
                            <div className="flex items-center mb-2">
                              <div className={`w-8 h-8 rounded-full ${
                                selectedPaymentMethod === method.id ? 'bg-primary/20' : 'bg-gray-100'
                              } flex items-center justify-center ml-2`}>
                                {method.icon}
                              </div>
                              <span className="font-bold text-dark-500">{method.name}</span>
                            </div>
                            <p className="text-dark-300 text-xs pr-10">{method.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    {/* Summary */}
                    {amount && (
                      <div className="bg-gray-50 rounded-xl p-4 space-y-3">
                        <div className="flex justify-between items-center">
                          <p className="text-dark-300">مبلغ درخواستی:</p>
                          <p className="text-dark-500 font-bold">{formatCurrency(amount)}</p>
                        </div>
                        <div className="flex justify-between items-center">
                          <p className="text-dark-300">کارمزد:</p>
                          <p className="text-dark-500 font-bold">۰ تومان</p>
                        </div>
                        <div className="border-t border-gray-200 pt-3 flex justify-between items-center">
                          <p className="text-dark-500 font-bold">مبلغ نهایی پرداخت:</p>
                          <p className="text-primary font-bold text-lg">{formatCurrency(amount)}</p>
                        </div>
                      </div>
                    )}
                    
                    <div className="pt-4 border-t border-gray-100">
                      <button
                        type="submit"
                        disabled={!amount || isSubmitting}
                        className="bg-primary text-white text-center rounded-xl py-3 w-full disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center justify-center"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin ml-2" />
                            در حال پردازش...
                          </>
                        ) : (
                          'پرداخت و افزایش موجودی'
                        )}
                      </button>
                    </div>
                  </form>
                </div>
                
                {/* Right Side - Info */}
                <div className="lg:col-span-1">
                  <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-6">
                    <h2 className="text-xl font-bold text-dark-500">راهنمای افزایش موجودی</h2>
                    
                    <div className="space-y-4">
                      <div className="flex items-start">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center ml-3 mt-0.5">
                          <span className="text-primary font-bold">۱</span>
                        </div>
                        <div>
                          <p className="text-dark-500 font-bold mb-1">مبلغ دلخواه را وارد کنید</p>
                          <p className="text-dark-300 text-sm">حداقل مبلغ قابل افزایش: 100,000 تومان</p>
                        </div>
                      </div>
                      
                      <div className="flex items-start">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center ml-3 mt-0.5">
                          <span className="text-primary font-bold">۲</span>
                        </div>
                        <div>
                          <p className="text-dark-500 font-bold mb-1">انتخاب درگاه پرداخت</p>
                          <p className="text-dark-300 text-sm">درگاه مورد نظر خود را برای پرداخت انتخاب کنید</p>
                        </div>
                      </div>
                      
                      <div className="flex items-start">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center ml-3 mt-0.5">
                          <span className="text-primary font-bold">۳</span>
                        </div>
                        <div>
                          <p className="text-dark-500 font-bold mb-1">انجام پرداخت</p>
                          <p className="text-dark-300 text-sm">پرداخت از طریق درگاه امن بانکی انجام می‌شود</p>
                        </div>
                      </div>
                      
                      <div className="flex items-start">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center ml-3 mt-0.5">
                          <span className="text-primary font-bold">۴</span>
                        </div>
                        <div>
                          <p className="text-dark-500 font-bold mb-1">افزایش آنی موجودی</p>
                          <p className="text-dark-300 text-sm">پس از پرداخت موفق، موجودی کیف پول شما به صورت آنی افزایش می‌یابد</p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="bg-success/10 border border-success/25 rounded-xl p-4 flex items-start">
                      <CheckCircle className="text-success w-5 h-5 ml-3 mt-0.5" />
                      <div>
                        <p className="text-dark-500 font-bold mb-1">بدون کارمزد</p>
                        <p className="text-dark-300 text-sm">
                          افزایش موجودی از طریق درگاه پرداخت، بدون کارمزد است.
                        </p>
                      </div>
                    </div>
                    
                    <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 flex items-start">
                      <CreditCard className="text-primary w-5 h-5 ml-3 mt-0.5" />
                      <div>
                        <p className="text-dark-500 font-bold mb-1">پیگیری تراکنش‌ها</p>
                        <p className="text-dark-300 text-sm">
                          برای مشاهده تاریخچه پرداخت‌های خود در همین صفحه به بخش تاریخچه تراکنش‌ها مراجعه کنید.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Transaction History */}
            <div className="shadow-[0px_2px_12px_0px_#00000014] border-[3px] border-white rounded-2xl p-4 md:p-6 bg-white/45">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-dark-500">تاریخچه تراکنش‌های افزایش موجودی</h2>
                <button
                  className="text-primary flex items-center hover:underline"
                  onClick={() => setShowAllTransactions(!showAllTransactions)}
                >
                  {showAllTransactions ? 'نمایش کمتر' : 'مشاهده همه'}
                  <ChevronDown className="mr-1 w-4 h-4" />
                </button>
              </div>
              
              {/* Filters and Search (could be expanded) */}
              <div className="flex flex-wrap items-center justify-between mb-4 bg-white p-4 rounded-xl border border-gray-100">
                <div className="flex items-center">
                  <Filter className="w-5 h-5 text-gray-500 ml-2" />
                  <span className="text-dark-500 text-sm">فیلترها</span>
                </div>
                <div className="flex items-center mt-2 sm:mt-0">
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="جستجو در تراکنش‌ها..."
                      className="bg-gray-50 border border-gray-200 rounded-lg py-2 px-4 pl-10 text-sm focus:outline-none"
                    />
                    <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                  </div>
                </div>
              </div>
              
              {isLoadingTransactions ? (
                <div className="flex justify-center items-center h-40">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
              ) : transactions.length === 0 ? (
                <div className="bg-white rounded-xl border border-gray-100 p-6 text-center">
                  <p className="text-dark-300">هیچ تراکنشی یافت نشد</p>
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[700px]">
                      <thead>
                        <tr className="bg-gray-50 border-b border-gray-100">
                          <th className="py-3 px-4 text-right text-dark-300 font-medium">مبلغ</th>
                          <th className="py-3 px-4 text-right text-dark-300 font-medium">تاریخ</th>
                          <th className="py-3 px-4 text-right text-dark-300 font-medium">روش پرداخت</th>
                          <th className="py-3 px-4 text-right text-dark-300 font-medium">کد پیگیری</th>
                          <th className="py-3 px-4 text-right text-dark-300 font-medium">وضعیت</th>
                        </tr>
                      </thead>
                      <tbody>
                        {transactions.slice(0, showAllTransactions ? undefined : 3).map((tx) => {
                          const statusInfo = getStatusInfo(tx.status);
                          return (
                            <tr key={tx.id} className="border-b border-gray-100 hover:bg-gray-50">
                              <td className="py-4 px-4">
                                <div className="flex items-center">
                                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center ml-3">
                                    <ArrowDown className="w-4 h-4 text-primary" />
                                  </div>
                                  <span className="text-dark-500 font-medium">{formatCurrency(tx.amount)}</span>
                                </div>
                              </td>
                              <td className="py-4 px-4 text-dark-400">
                                {formatDate(tx.created_at)}
                              </td>
                              <td className="py-4 px-4 text-dark-400">
                                {getPaymentMethodName(tx.payment_method)}
                              </td>
                              <td className="py-4 px-4 text-dark-400 font-mono">
                                {tx.tracking_code || '—'}
                              </td>
                              <td className="py-4 px-4">
                                <span className={`px-3 py-1 rounded-full text-xs ${statusInfo.color}`}>
                                  {statusInfo.text}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  
                  {!showAllTransactions && transactions.length > 3 && (
                    <div className="p-4 border-t border-gray-100 text-center">
                      <button
                        onClick={() => setShowAllTransactions(true)}
                        className="text-primary text-sm hover:underline"
                      >
                        نمایش همه {transactions.length} تراکنش
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}