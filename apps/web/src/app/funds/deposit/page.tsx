"use client";

import { useState, useEffect } from "react";
import Navbar from "../../../components/Navbar";
import Sidebar from "../../../components/Sidebar";
import { CreditCard, CheckCircle, AlertCircle, Loader2, ArrowDown, Filter, ChevronDown, Search, RefreshCw } from "lucide-react";
import { useSupabase } from "../../../hooks/useSupabase";
import { useToast } from "@/components/ui/use-toast";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";

// Define form schema with Zod
const depositFormSchema = z.object({
  amount: z.string()
    .min(1, { message: "مبلغ الزامی است" })
    .refine(val => !isNaN(Number(val.replace(/,/g, ''))), {
      message: "مبلغ باید عدد باشد",
    })
    .refine(val => Number(val.replace(/,/g, '')) >= 100000, {
      message: "حداقل مبلغ افزایش موجودی 100,000 تومان است",
    }),
  paymentMethod: z.string({ required_error: "انتخاب درگاه پرداخت الزامی است" }),
});

type DepositFormValues = z.infer<typeof depositFormSchema>;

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
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoadingTransactions, setIsLoadingTransactions] = useState(true);
  const [showAllTransactions, setShowAllTransactions] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [balance, setBalance] = useState<number>(5000000); // Default balance
  
  // Initialize form with react-hook-form and zod validation
  const form = useForm<DepositFormValues>({
    resolver: zodResolver(depositFormSchema),
    defaultValues: {
      amount: "",
      paymentMethod: "zarinpal",
    },
  });
  
  // Get amount value for preview
  const amountValue = form.watch("amount") || "0";
  const numericAmount = Number(amountValue.replace(/,/g, ''));
  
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
  
  // Fetch transactions and balance data
  const fetchData = async () => {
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

      // In a real implementation, also fetch wallet balance
      // const { data: walletData } = await supabase
      //   .from('wallets')
      //   .select('balance')
      //   .single();
      
      // setBalance(walletData?.balance || 0);
      
    } catch (err) {
      console.error("Error fetching data:", err);
      toast({
        title: "خطا در بارگذاری اطلاعات",
        description: "مشکلی در دریافت اطلاعات رخ داده است. لطفا مجددا تلاش کنید.",
        variant: "destructive",
      });
    } finally {
      setIsLoadingTransactions(false);
    }
  };
  
  // Refresh data 
  const refreshData = async () => {
    setIsRefreshing(true);
    await fetchData();
    setIsRefreshing(false);
    
    toast({
      title: "اطلاعات به‌روزرسانی شد",
      description: "آخرین تراکنش‌ها و موجودی کیف پول به‌روزرسانی شد.",
    });
  };
  
  // Initial data fetch
  useEffect(() => {
    fetchData();
  }, []);
  
  // Form submission handler
  const onSubmit = async (values: DepositFormValues) => {
    setIsSubmitting(true);
    
    try {
      // Get selected payment method
      const paymentMethod = paymentMethods.find(p => p.id === values.paymentMethod);
      
      // In a real implementation, create a payment request in the database and redirect to payment gateway
      console.log('Submitting deposit request:', values);
      
      toast({
        title: "هدایت به درگاه پرداخت",
        description: `در حال اتصال به درگاه پرداخت ${paymentMethod?.name}...`,
      });
      
      // Simulate API call with delay
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Generate tracking code
      const trackingCode = paymentMethod?.id.toUpperCase() + Math.floor(Math.random() * 1000000).toString().padStart(9, '0');
      
      // Add new transaction to list (simulating successful payment)
      const newTransaction: Transaction = {
        id: "tx" + Date.now().toString(),
        amount: Number(values.amount.replace(/,/g, '')),
        created_at: new Date().toISOString(),
        status: "completed",
        payment_method: values.paymentMethod,
        description: "افزایش موجودی کیف پول",
        tracking_code: trackingCode
      };
      
      setTransactions([newTransaction, ...transactions]);
      
      // Update balance (in a real app, this would be fetched from the server)
      setBalance(prev => prev + Number(values.amount.replace(/,/g, '')));
      
      // Show success notification
      toast({
        title: "پرداخت موفق",
        description: `مبلغ ${formatCurrency(values.amount)} با موفقیت به کیف پول شما افزوده شد.`,
        variant: "default",
      });
      
      // Reset form
      form.reset();
      
    } catch (error) {
      console.error('Error in payment process:', error);
      
      toast({
        title: "خطا در پرداخت",
        description: "متأسفانه در پردازش پرداخت خطایی رخ داد. لطفاً دوباره تلاش کنید.",
        variant: "destructive",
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

  // Handle amount input with formatting
  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/[^\d]/g, '');
    form.setValue("amount", value.replace(/\B(?=(\d{3})+(?!\d))/g, ','), { shouldValidate: true });
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-6xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-3xl font-bold text-dark-500">افزایش موجودی کیف پول</h1>
              <div className="flex items-center space-x-4 space-x-reverse">
                <Badge variant="outline" className="px-3 py-1 text-sm bg-white border-2">
                  موجودی فعلی: {formatCurrency(balance)}
                </Badge>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={refreshData} 
                  disabled={isRefreshing}
                >
                  {isRefreshing ? (
                    <>
                      <Loader2 className="h-4 w-4 ml-2 animate-spin" />
                      در حال به‌روزرسانی...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-4 w-4 ml-2" />
                      به‌روزرسانی
                    </>
                  )}
                </Button>
              </div>
            </div>
            
            <div className="shadow-[0px_2px_12px_0px_#00000014] border-[3px] border-white rounded-2xl p-4 md:p-6 bg-white/45 mb-8">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Side - Form */}
                <div className="lg:col-span-2">
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="bg-white rounded-2xl border border-gray-100 p-6 space-y-6">
                      <FormField
                        control={form.control}
                        name="amount"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-dark-500">مبلغ افزایش موجودی (تومان)</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="مبلغ را وارد کنید"
                                className="bg-white w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none text-dark-400"
                                value={field.value}
                                onChange={handleAmountChange}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      {/* Quick Amounts */}
                      <div>
                        <Label className="text-dark-500 mb-2 block">مبالغ پیشنهادی</Label>
                        <div className="grid grid-cols-3 gap-2">
                          {[500000, 1000000, 2000000, 5000000, 10000000, 20000000].map((value) => (
                            <Button
                              key={value}
                              type="button"
                              variant="outline"
                              className="border border-gray-200 rounded-xl hover:bg-primary/5 transition-colors"
                              onClick={() => form.setValue("amount", value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','), { shouldValidate: true })}
                            >
                              {value.toLocaleString('fa-IR')} تومان
                            </Button>
                          ))}
                        </div>
                      </div>
                      
                      {/* Payment Methods */}
                      <FormField
                        control={form.control}
                        name="paymentMethod"
                        render={({ field }) => (
                          <FormItem className="space-y-3">
                            <FormLabel className="text-dark-500">انتخاب درگاه پرداخت</FormLabel>
                            <FormControl>
                              <RadioGroup
                                onValueChange={field.onChange}
                                defaultValue={field.value}
                                className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3"
                              >
                                {paymentMethods.map((method) => (
                                  <div
                                    key={method.id}
                                    className={`border-2 rounded-xl p-4 cursor-pointer transition-colors ${
                                      field.value === method.id 
                                        ? 'border-primary/30 bg-primary/5' 
                                        : 'border-gray-200 hover:bg-gray-50'
                                    }`}
                                  >
                                    <RadioGroupItem
                                      value={method.id}
                                      id={method.id}
                                      className="sr-only"
                                    />
                                    <Label
                                      htmlFor={method.id}
                                      className="cursor-pointer block"
                                    >
                                      <div className="flex items-center mb-2">
                                        <div className={`w-8 h-8 rounded-full ${
                                          field.value === method.id ? 'bg-primary/20' : 'bg-gray-100'
                                        } flex items-center justify-center ml-2`}>
                                          {method.icon}
                                        </div>
                                        <span className="font-bold text-dark-500">{method.name}</span>
                                      </div>
                                      <p className="text-dark-300 text-xs pr-10">{method.description}</p>
                                    </Label>
                                  </div>
                                ))}
                              </RadioGroup>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      {/* Summary */}
                      {numericAmount > 0 && (
                        <div className="bg-gray-50 rounded-xl p-4 space-y-3">
                          <div className="flex justify-between items-center">
                            <p className="text-dark-300">مبلغ درخواستی:</p>
                            <p className="text-dark-500 font-bold">{formatCurrency(numericAmount)}</p>
                          </div>
                          <div className="flex justify-between items-center">
                            <p className="text-dark-300">کارمزد:</p>
                            <p className="text-dark-500 font-bold">۰ تومان</p>
                          </div>
                          <div className="border-t border-gray-200 pt-3 flex justify-between items-center">
                            <p className="text-dark-500 font-bold">مبلغ نهایی پرداخت:</p>
                            <p className="text-primary font-bold text-lg">{formatCurrency(numericAmount)}</p>
                          </div>
                        </div>
                      )}
                      
                      <div className="pt-4 border-t border-gray-100">
                        <Button
                          type="submit"
                          disabled={!form.formState.isValid || isSubmitting}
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
                        </Button>
                      </div>
                    </form>
                  </Form>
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
                <Button
                  variant="link"
                  className="text-primary flex items-center hover:underline"
                  onClick={() => setShowAllTransactions(!showAllTransactions)}
                >
                  {showAllTransactions ? 'نمایش کمتر' : 'مشاهده همه'}
                  <ChevronDown className="mr-1 w-4 h-4" />
                </Button>
              </div>
              
              {/* Filters and Search */}
              <div className="flex flex-wrap items-center justify-between mb-4 bg-white p-4 rounded-xl border border-gray-100">
                <div className="flex items-center">
                  <Filter className="w-5 h-5 text-gray-500 ml-2" />
                  <span className="text-dark-500 text-sm">فیلترها</span>
                </div>
                <div className="flex items-center mt-2 sm:mt-0">
                  <div className="relative">
                    <Input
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
                  <p className="text-dark-300">تاکنون هیچ تراکنشی انجام نشده است.</p>
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
                  <table className="w-full">
                    <thead className="bg-gray-50 text-dark-300 text-sm">
                      <tr>
                        <th className="py-3 px-4 text-right font-medium">شناسه تراکنش</th>
                        <th className="py-3 px-4 text-right font-medium">تاریخ</th>
                        <th className="py-3 px-4 text-right font-medium">مبلغ</th>
                        <th className="py-3 px-4 text-right font-medium">درگاه پرداخت</th>
                        <th className="py-3 px-4 text-right font-medium">وضعیت</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {transactions.slice(0, showAllTransactions ? undefined : 3).map((tx) => {
                        const statusInfo = getStatusInfo(tx.status);
                        
                        return (
                          <tr key={tx.id} className="hover:bg-gray-50 transition-colors">
                            <td className="py-3 px-4">
                              <p className="text-dark-500">{tx.tracking_code || '-'}</p>
                            </td>
                            <td className="py-3 px-4">
                              <p className="text-dark-500">{formatDate(tx.created_at)}</p>
                            </td>
                            <td className="py-3 px-4">
                              <p className="text-dark-500 font-medium">{formatCurrency(tx.amount)}</p>
                            </td>
                            <td className="py-3 px-4">
                              <p className="text-dark-500">{getPaymentMethodName(tx.payment_method)}</p>
                            </td>
                            <td className="py-3 px-4">
                              <span className={`inline-flex px-2 py-1 rounded-full text-xs ${statusInfo.color}`}>
                                {statusInfo.text}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
              
              {transactions.length > 3 && !showAllTransactions && (
                <div className="mt-4 text-center">
                  <Button
                    variant="outline"
                    onClick={() => setShowAllTransactions(true)}
                    className="text-primary"
                  >
                    نمایش همه تراکنش‌ها
                    <ArrowDown className="mr-2 w-4 h-4" />
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}