"use client";

import { useState, useEffect } from "react";
import Navbar from "../../../components/Navbar";
import Sidebar from "../../../components/Sidebar";
import { CreditCard, CheckCircle, AlertCircle, Loader2, ArrowDown, Filter, ChevronDown, Search, ExternalLink } from "lucide-react";
import { useSupabase } from "../../../hooks/useSupabase";
import { useRouter, useSearchParams } from "next/navigation";
import axios from "axios";
import { PaymentStatusModal } from "@/components/ui/payment-status-modal";
import { TransactionTimeline } from "@/components/ui/transaction-timeline";
import Link from "next/link";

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
  transaction_id: string;
  amount: string;
  created_at: string;
  status: 'completed' | 'pending' | 'failed' | 'canceled';
  payment_method?: string;
  description: string;
  reference_id?: string;
  payment_url?: string;
  currency: string;
  completed_at?: string;
};

// API response types
interface DepositResponse {
  transaction_id: string;
  amount: string;
  status: string;
  payment_url: string;
  created_at: string;
}

interface DepositHistoryResponse {
  transactions: Transaction[];
  total_count: number;
}

interface CallbackStatusResponse {
  success: boolean;
  transaction_id?: string;
  message: string;
  redirect_url?: string;
}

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
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const [amount, setAmount] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>("zarinpal");
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoadingTransactions, setIsLoadingTransactions] = useState(true);
  const [showAllTransactions, setShowAllTransactions] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{type: 'success' | 'error' | 'info'; message: string} | null>(null);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Check for status parameters
  useEffect(() => {
    const status = searchParams.get('status');
    const txId = searchParams.get('transaction_id');
    
    if (status === 'success' && txId) {
      setStatusMessage({
        type: 'success',
        message: 'پرداخت با موفقیت انجام شد و موجودی کیف پول شما افزایش یافت.'
      });
      // Refresh transactions to show the new one
      fetchTransactions();
      
      // If transaction ID is provided, check its status and display modal
      if (txId) {
        checkAndDisplayTransaction(txId);
      }
    } else if (status === 'failed') {
      const reason = searchParams.get('reason') || 'نامشخص';
      setStatusMessage({
        type: 'error',
        message: `پرداخت ناموفق بود. دلیل: ${reason}`
      });
      
      // If transaction ID is provided, check its status and display modal
      if (txId) {
        checkAndDisplayTransaction(txId);
      }
    }
  }, [searchParams]);
  
  // Handle checking and displaying transaction details
  const checkAndDisplayTransaction = async (transactionId: string) => {
    try {
      const response = await axios.get<CallbackStatusResponse>(`/api/callback/check/${transactionId}`);
      
      if (response.data && response.data.transaction_id) {
        // Get detailed transaction data
        const txResponse = await axios.get<any>(`/api/deposits/${transactionId}`);
        
        if (txResponse.data) {
          // Set selected transaction and open modal
          setSelectedTransaction({
            transaction_id: transactionId,
            amount: txResponse.data.amount || "0",
            created_at: txResponse.data.created_at || new Date().toISOString(),
            status: txResponse.data.status || "PENDING",
            payment_method: txResponse.data.payment_method || "zarinpal",
            description: txResponse.data.description || "افزایش موجودی",
            reference_id: txResponse.data.reference_id,
            payment_url: txResponse.data.payment_url,
            currency: txResponse.data.currency || "IRT",
            completed_at: txResponse.data.completed_at
          });
          setIsModalOpen(true);
        }
      }
    } catch (err) {
      console.error('Error checking transaction:', err);
      
      // If we can't get the transaction details, at least show what we know
      if (transactionId) {
        setSelectedTransaction({
          transaction_id: transactionId,
          amount: "",
          created_at: new Date().toISOString(),
          status: "PENDING",
          description: "افزایش موجودی",
          currency: "IRT"
        });
        setIsModalOpen(true);
      }
    }
  };  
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
  async function fetchTransactions() {
    setIsLoadingTransactions(true);
    
    try {
      // Call the actual API
      const response = await axios.get<DepositHistoryResponse>('/api/deposits');
      if (response.data && response.data.transactions) {
        setTransactions(response.data.transactions);
      } else {
        // Fallback to empty array if no transactions
        setTransactions([]);
      }
    } catch (err) {
      console.error("Error fetching transactions:", err);
      setTransactions([]);
    } finally {
      setIsLoadingTransactions(false);
    }
  }
  
  // Load transactions when component mounts
  useEffect(() => {
    fetchTransactions();
  }, []);
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    
    try {
      // Parse the amount (remove commas)
      const amountValue = parseInt(amount.replace(/,/g, ''));
      
      if (isNaN(amountValue) || amountValue <= 0) {
        throw new Error('لطفا مبلغ معتبر وارد کنید');
      }
      
      // Get the return URL (current page)
      const returnUrl = window.location.href;
      
      // Make API call to create deposit
      const response = await axios.post<DepositResponse>('/api/deposits', {
        amount: amountValue,
        description: 'افزایش موجودی کیف پول',
        return_url: returnUrl,
      });
      
      if (response.data && response.data.payment_url) {
        // Show notification
        addNotification({
          type: 'info',
          title: 'هدایت به درگاه پرداخت',
          message: 'در حال هدایت شما به درگاه پرداخت، لطفا منتظر بمانید...',
          duration: 5000
        });
        
        // Redirect to payment gateway
        window.location.href = response.data.payment_url;
      } else {
        throw new Error('مشکلی در اتصال به درگاه پرداخت رخ داد');
      }
    } catch (err: any) {
      console.error('Error in handleSubmit:', err);
      setError(err.response?.data?.detail || err.message || 'خطا در ثبت درخواست افزایش موجودی');
      
      addNotification({
        type: 'error',
        title: 'خطا',
        message: err.response?.data?.detail || err.message || 'خطا در ثبت درخواست افزایش موجودی',
        duration: 8000
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Check transaction status
  const checkTransactionStatus = async (transactionId: string) => {
    try {
      const response = await axios.get<CallbackStatusResponse>(`/api/callback/check/${transactionId}`);
      if (response.data) {
        if (response.data.success) {
          addNotification({
            type: 'success',
            title: 'پرداخت موفق',
            message: response.data.message || 'پرداخت با موفقیت انجام شد',
            duration: 5000
          });
        } else {
          addNotification({
            type: 'error',
            title: 'وضعیت پرداخت',
            message: response.data.message || 'پرداخت هنوز تکمیل نشده است',
            duration: 5000
          });
        }
        // Refresh transactions
        fetchTransactions();
      }
    } catch (err) {
      console.error('Error checking transaction status:', err);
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
              {/* Status Messages */}
              {statusMessage && (
                <div className={`${
                  statusMessage.type === 'success' ? 'bg-green-100 border-green-300' : 
                  statusMessage.type === 'error' ? 'bg-red-100 border-red-300' : 
                  'bg-blue-100 border-blue-300'
                } border rounded-xl p-4 mb-6 flex items-center`}>
                  {statusMessage.type === 'success' ? (
                    <CheckCircle className="text-green-500 w-6 h-6 ml-3" />
                  ) : statusMessage.type === 'error' ? (
                    <AlertCircle className="text-red-500 w-6 h-6 ml-3" />
                  ) : (
                    <CreditCard className="text-blue-500 w-6 h-6 ml-3" />
                  )}
                  <div>
                    <p className="font-bold text-dark-500">
                      {statusMessage.type === 'success' ? 'موفقیت' : 
                      statusMessage.type === 'error' ? 'خطا' : 'اطلاعات'}
                    </p>
                    <p className="text-dark-300 text-sm">{statusMessage.message}</p>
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
                    
                    {/* Payment Methods - Only show Zarinpal for now */}
                    <div>
                      <label className="block text-dark-500 mb-2">انتخاب درگاه پرداخت</label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                        {paymentMethods.filter(m => m.id === 'zarinpal').map((method) => (
                          <div
                            key={method.id}
                            className="border-2 rounded-xl p-4 cursor-pointer transition-colors border-primary/30 bg-primary/5"
                          >
                            <div className="flex items-center mb-2">
                              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center ml-2">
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
                          <p className="text-dark-300 text-sm">حداقل مبلغ قابل افزایش: 10,000 تومان</p>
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
                <button 
                  className="bg-primary/10 text-primary px-4 py-2 rounded-lg text-sm flex items-center"
                  onClick={() => fetchTransactions()}
                >
                  <Loader2 className={`w-4 h-4 ml-2 ${isLoadingTransactions ? 'animate-spin' : ''}`} />
                  بروزرسانی
                </button>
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
                          <th className="py-3 px-4 text-right text-dark-300 font-medium">شناسه پرداخت</th>
                          <th className="py-3 px-4 text-right text-dark-300 font-medium">وضعیت</th>
                          <th className="py-3 px-4 text-right text-dark-300 font-medium">عملیات</th>
                        </tr>
                      </thead>
                      <tbody>
                        {transactions.slice(0, showAllTransactions ? undefined : 3).map((tx) => {
                          const statusInfo = getStatusInfo(tx.status);
                          return (
                            <tr key={tx.transaction_id} className="border-b border-gray-100 hover:bg-gray-50">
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
                                {getPaymentMethodName(tx.payment_method || 'zarinpal')}
                              </td>
                              <td className="py-4 px-4 text-dark-400 font-mono">
                                {tx.reference_id || '—'}
                              </td>
                              <td className="py-4 px-4">
                                <span className={`px-3 py-1 rounded-full text-xs ${statusInfo.color}`}>
                                  {statusInfo.text}
                                </span>
                              </td>
                              <td className="py-4 px-4">
                                {tx.status === 'pending' && (
                                  <button
                                    onClick={() => checkTransactionStatus(tx.transaction_id)}
                                    className="text-primary text-sm px-3 py-1 border border-primary/20 rounded-md hover:bg-primary/5"
                                  >
                                    بررسی وضعیت
                                  </button>
                                )}
                                {tx.payment_url && tx.status === 'pending' && (
                                  <a
                                    href={tx.payment_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-primary text-sm px-3 py-1 border border-primary/20 rounded-md hover:bg-primary/5 mr-2 inline-flex items-center"
                                  >
                                    پرداخت مجدد
                                    <ExternalLink className="w-3 h-3 mr-1" />
                                  </a>
                                )}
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