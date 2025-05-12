"use client";

import { useState, useEffect } from "react";
import Navbar from "../../../../../components/Navbar";
import Sidebar from "../../../../../components/Sidebar";
import { useSupabase } from "../../../../../hooks/useSupabase";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle, Upload, ArrowLeft, Loader2, Info, Calculator, Clock } from "lucide-react";
import Link from "next/link";

// Limit type definitions
type LimitCategory = {
  id: string;
  name: string;
  description: string;
  currentLimit: number;
  maxLimit: number;
  unit: string;
};

// Request status type
type RequestStatus = "pending" | "approved" | "rejected";

// Request history type
type RequestHistory = {
  id: string;
  created_at: string;
  status: RequestStatus;
  category: string;
  requested_amount: number;
  response_time?: string;
  reason?: string;
};

export default function CeilingIncreasePage() {
  const { supabase } = useSupabase();
  const router = useRouter();
  
  // Form state
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [requestedAmount, setRequestedAmount] = useState<string>("");
  const [reason, setReason] = useState<string>("");
  const [userVerification, setUserVerification] = useState<{
    identity: boolean;
    address: boolean;
    phone: boolean;
  }>({ identity: false, address: false, phone: false });
  
  // UI state
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);
  const [requestsHistory, setRequestsHistory] = useState<RequestHistory[]>([]);
  
  // Limit categories
  const [limitCategories, setLimitCategories] = useState<LimitCategory[]>([
    {
      id: "daily_buy",
      name: "سقف خرید روزانه",
      description: "حداکثر مقدار طلا که می‌توانید در یک روز خریداری کنید",
      currentLimit: 50,
      maxLimit: 200,
      unit: "گرم"
    },
    {
      id: "daily_sell",
      name: "سقف فروش روزانه",
      description: "حداکثر مقدار طلا که می‌توانید در یک روز بفروشید",
      currentLimit: 50,
      maxLimit: 200,
      unit: "گرم"
    },
    {
      id: "monthly_trade",
      name: "سقف معاملات ماهانه",
      description: "حداکثر حجم معاملات شما در یک ماه",
      currentLimit: 500,
      maxLimit: 2000,
      unit: "گرم"
    },
    {
      id: "deposit_limit",
      name: "سقف واریز وجه",
      description: "حداکثر مقدار واریز به کیف پول در یک روز",
      currentLimit: 100000000,
      maxLimit: 500000000,
      unit: "تومان"
    },
    {
      id: "withdrawal_limit",
      name: "سقف برداشت وجه",
      description: "حداکثر مقدار برداشت از کیف پول در یک روز",
      currentLimit: 100000000,
      maxLimit: 500000000,
      unit: "تومان"
    }
  ]);
  
  // Load user data and verification status
  useEffect(() => {
    async function loadUserData() {
      setIsLoading(true);
      
      try {
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session) {
          router.push('/account/login');
          return;
        }
        
        // In a real implementation, fetch from Supabase
        // const { data: userData, error } = await supabase
        //   .from('profiles')
        //   .select('kyc_status')
        //   .eq('id', session.user.id)
        //   .single();
        
        // For now, mock the verification status
        setUserVerification({
          identity: true,
          address: true,
          phone: true
        });
        
        // Mock request history
        const mockHistory: RequestHistory[] = [
          {
            id: "1",
            created_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
            status: "approved",
            category: "daily_buy",
            requested_amount: 100,
            response_time: new Date(Date.now() - 29 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: "2",
            created_at: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
            status: "rejected",
            category: "deposit_limit",
            requested_amount: 250000000,
            response_time: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
            reason: "نیاز به تکمیل مدارک بیشتر"
          },
          {
            id: "3",
            created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
            status: "pending",
            category: "monthly_trade",
            requested_amount: 1000,
          }
        ];
        
        setRequestsHistory(mockHistory);
      } catch (err) {
        console.error('Error loading user data:', err);
      } finally {
        setIsLoading(false);
      }
    }
    
    loadUserData();
  }, [router, supabase]);
  
  // Get category by ID
  const getCategoryById = (id: string): LimitCategory | undefined => {
    return limitCategories.find(cat => cat.id === id);
  };
  
  // Format currency
  const formatCurrency = (amount: number): string => {
    return amount.toLocaleString('fa-IR') + " تومان";
  };
  
  // Format date to Persian format
  const formatDate = (dateString: string): string => {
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
  
  // Get request status text and color
  const getStatusInfo = (status: RequestStatus) => {
    switch (status) {
      case 'approved':
        return { text: 'تایید شده', color: 'text-green-600 bg-green-50' };
      case 'pending':
        return { text: 'در حال بررسی', color: 'text-amber-600 bg-amber-50' };
      case 'rejected':
        return { text: 'رد شده', color: 'text-red-600 bg-red-50' };
      default:
        return { text: 'نامشخص', color: 'text-gray-600 bg-gray-50' };
    }
  };
  
  // Get category name by ID
  const getCategoryName = (id: string): string => {
    const category = getCategoryById(id);
    return category ? category.name : id;
  };
  
  // Form validation
  const isFormValid = (): boolean => {
    if (!selectedCategory) return false;
    if (!requestedAmount || isNaN(Number(requestedAmount))) return false;
    if (!reason || reason.length < 10) return false;
    
    const category = getCategoryById(selectedCategory);
    if (!category) return false;
    
    const amount = Number(requestedAmount);
    return amount > category.currentLimit && amount <= category.maxLimit;
  };
  
  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    
    try {
      // Validation
      if (!isFormValid()) {
        throw new Error("لطفا تمام فیلدها را به درستی پر کنید");
      }
      
      // Check if KYC is complete
      if (!userVerification.identity || !userVerification.address || !userVerification.phone) {
        throw new Error("برای درخواست افزایش سقف، باید احراز هویت خود را تکمیل کنید");
      }
      
      // Check if user is authenticated
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        router.push('/account/login');
        return;
      }
      
      // In a real implementation, add the request to Supabase
      // const { error: insertError } = await supabase
      //   .from('limit_increase_requests')
      //   .insert({
      //     user_id: session.user.id,
      //     category: selectedCategory,
      //     current_limit: getCategoryById(selectedCategory)?.currentLimit,
      //     requested_amount: Number(requestedAmount),
      //     reason: reason,
      //     status: 'pending',
      //     created_at: new Date().toISOString()
      //   });
      
      // For now, just simulate a successful request
      setTimeout(() => {
        // Add to request history
        setRequestsHistory([
          {
            id: `request_${Date.now()}`,
            created_at: new Date().toISOString(),
            status: "pending",
            category: selectedCategory,
            requested_amount: Number(requestedAmount),
          },
          ...requestsHistory
        ]);
        
        // Show success message
        setSuccess(true);
        
        // Reset form
        setSelectedCategory("");
        setRequestedAmount("");
        setReason("");
      }, 1500);
    } catch (err: any) {
      console.error('Error submitting request:', err);
      setError(err.message || 'خطا در ثبت درخواست. لطفا مجددا تلاش کنید.');
    } finally {
      setIsSubmitting(false);
    }
  };
  
  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-5xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-bold text-dark-500">درخواست افزایش سقف</h1>
              <Link href="/dashboard" className="text-primary flex items-center hover:underline">
                <ArrowLeft className="h-4 w-4 ml-1" />
                بازگشت به داشبورد
              </Link>
            </div>
            
            {isLoading ? (
              <div className="flex justify-center items-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Main Content - Left (Form) */}
                <div className="lg:col-span-2">
                  {success ? (
                    <div className="bg-white rounded-2xl shadow-sm p-8 text-center">
                      <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
                        <CheckCircle className="w-8 h-8 text-green-500" />
                      </div>
                      <h2 className="text-xl font-bold text-dark-500 mb-2">درخواست شما با موفقیت ثبت شد</h2>
                      <p className="text-dark-300 mb-6">
                        درخواست افزایش سقف شما ثبت شد و در حال بررسی توسط کارشناسان ما است. 
                        نتیجه از طریق پیامک به شما اطلاع داده خواهد شد.
                      </p>
                      <div className="mt-6">
                        <button 
                          onClick={() => setSuccess(false)}
                          className="bg-primary text-white rounded-xl px-6 py-3"
                        >
                          درخواست جدید
                        </button>
                      </div>
                    </div>
                  ) : !userVerification.identity || !userVerification.address || !userVerification.phone ? (
                    <div className="bg-white rounded-2xl shadow-sm p-6 md:p-8">
                      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6 flex items-start">
                        <AlertCircle className="text-amber-500 w-6 h-6 ml-3 flex-shrink-0 mt-1" />
                        <div>
                          <h3 className="font-bold text-dark-500 mb-1">نیاز به تکمیل احراز هویت</h3>
                          <p className="text-dark-400 text-sm">
                            برای درخواست افزایش سقف، لازم است ابتدا مراحل احراز هویت خود را تکمیل کنید.
                          </p>
                          
                          <div className="mt-4 space-y-3">
                            <div className="flex items-center">
                              <div className={`w-5 h-5 rounded-full ml-2 flex items-center justify-center ${userVerification.identity ? 'bg-green-100' : 'bg-gray-200'}`}>
                                {userVerification.identity ? 
                                  <CheckCircle className="w-3 h-3 text-green-500" /> : 
                                  <span className="w-3 h-3 text-gray-500 text-xs">!</span>
                                }
                              </div>
                              <span className={userVerification.identity ? 'text-dark-500' : 'text-dark-300'}>احراز هویت</span>
                            </div>
                            <div className="flex items-center">
                              <div className={`w-5 h-5 rounded-full ml-2 flex items-center justify-center ${userVerification.address ? 'bg-green-100' : 'bg-gray-200'}`}>
                                {userVerification.address ? 
                                  <CheckCircle className="w-3 h-3 text-green-500" /> : 
                                  <span className="w-3 h-3 text-gray-500 text-xs">!</span>
                                }
                              </div>
                              <span className={userVerification.address ? 'text-dark-500' : 'text-dark-300'}>تایید آدرس</span>
                            </div>
                            <div className="flex items-center">
                              <div className={`w-5 h-5 rounded-full ml-2 flex items-center justify-center ${userVerification.phone ? 'bg-green-100' : 'bg-gray-200'}`}>
                                {userVerification.phone ? 
                                  <CheckCircle className="w-3 h-3 text-green-500" /> : 
                                  <span className="w-3 h-3 text-gray-500 text-xs">!</span>
                                }
                              </div>
                              <span className={userVerification.phone ? 'text-dark-500' : 'text-dark-300'}>تایید شماره تماس</span>
                            </div>
                          </div>
                          
                          <div className="mt-6">
                            <Link href="/customer/profile/edit" className="bg-primary text-white rounded-lg px-4 py-2 text-sm">
                              تکمیل احراز هویت
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-white rounded-2xl shadow-sm p-6 md:p-8">
                      <p className="text-dark-300 mb-6">
                        از طریق این فرم می‌توانید درخواست افزایش سقف معاملات و تراکنش‌های خود را ثبت کنید. 
                        درخواست شما پس از بررسی توسط کارشناسان، تایید یا رد خواهد شد.
                      </p>
                      
                      {error && (
                        <div className="bg-red-100 border border-red-300 rounded-xl p-4 mb-6 flex items-center">
                          <AlertCircle className="text-red-500 w-5 h-5 ml-3 flex-shrink-0" />
                          <p className="text-red-600 text-sm">{error}</p>
                        </div>
                      )}
                      
                      <form onSubmit={handleSubmit} className="space-y-6">
                        {/* Category Selection */}
                        <div>
                          <label htmlFor="category" className="block text-dark-500 mb-2 font-medium">
                            نوع سقف <span className="text-red-500">*</span>
                          </label>
                          <select
                            id="category"
                            className="w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none"
                            value={selectedCategory}
                            onChange={(e) => setSelectedCategory(e.target.value)}
                            required
                          >
                            <option value="" disabled>انتخاب کنید</option>
                            {limitCategories.map((category) => (
                              <option key={category.id} value={category.id}>
                                {category.name} (فعلی: {category.unit === "تومان" ? formatCurrency(category.currentLimit) : `${category.currentLimit} ${category.unit}`})
                              </option>
                            ))}
                          </select>
                        </div>
                        
                        {/* Requested Amount */}
                        {selectedCategory && (
                          <div>
                            <label htmlFor="requestedAmount" className="block text-dark-500 mb-2 font-medium">
                              مقدار درخواستی <span className="text-red-500">*</span>
                            </label>
                            <div className="relative">
                              <input
                                id="requestedAmount"
                                type="number"
                                className="w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none"
                                placeholder="مقدار مورد نظر را وارد کنید"
                                value={requestedAmount}
                                onChange={(e) => setRequestedAmount(e.target.value)}
                                min={getCategoryById(selectedCategory)?.currentLimit}
                                max={getCategoryById(selectedCategory)?.maxLimit}
                                required
                              />
                              <div className="absolute left-4 top-0 h-full flex items-center text-dark-300">
                                {getCategoryById(selectedCategory)?.unit}
                              </div>
                            </div>
                            <div className="flex justify-between mt-2 text-xs text-dark-300">
                              <span>حداقل: {getCategoryById(selectedCategory)?.currentLimit} {getCategoryById(selectedCategory)?.unit}</span>
                              <span>حداکثر: {getCategoryById(selectedCategory)?.maxLimit} {getCategoryById(selectedCategory)?.unit}</span>
                            </div>
                          </div>
                        )}
                        
                        {/* Reason */}
                        <div>
                          <label htmlFor="reason" className="block text-dark-500 mb-2 font-medium">
                            دلیل درخواست <span className="text-red-500">*</span>
                          </label>
                          <textarea
                            id="reason"
                            className="w-full border border-gray-300 rounded-xl p-4 h-32 focus:outline-none resize-none"
                            placeholder="لطفا دلیل نیاز به افزایش سقف را توضیح دهید..."
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            required
                            minLength={10}
                          />
                          <p className="text-xs text-dark-300 mt-1">
                            توضیح دهید که چرا به این افزایش سقف نیاز دارید و چگونه از آن استفاده خواهید کرد
                          </p>
                        </div>
                        
                        {/* Submit Button */}
                        <div className="pt-4">
                          <button
                            type="submit"
                            disabled={isSubmitting || !isFormValid()}
                            className="bg-primary text-white rounded-xl py-3 px-8 flex items-center justify-center disabled:bg-gray-300 disabled:cursor-not-allowed"
                          >
                            {isSubmitting ? (
                              <>
                                <Loader2 className="w-5 h-5 animate-spin ml-2" />
                                در حال ارسال...
                              </>
                            ) : (
                              "ثبت درخواست"
                            )}
                          </button>
                        </div>
                      </form>
                    </div>
                  )}

                  {/* Requests History */}
                  {requestsHistory.length > 0 && (
                    <div className="mt-8">
                      <h2 className="text-lg font-bold text-dark-500 mb-4">تاریخچه درخواست‌ها</h2>
                      
                      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
                        <div className="overflow-x-auto">
                          <table className="w-full min-w-[700px]">
                            <thead>
                              <tr className="bg-gray-50 border-b border-gray-200">
                                <th className="py-3 px-4 text-right text-dark-300 font-medium">تاریخ</th>
                                <th className="py-3 px-4 text-right text-dark-300 font-medium">نوع سقف</th>
                                <th className="py-3 px-4 text-right text-dark-300 font-medium">مقدار درخواستی</th>
                                <th className="py-3 px-4 text-right text-dark-300 font-medium">وضعیت</th>
                                <th className="py-3 px-4 text-right text-dark-300 font-medium">زمان پاسخ</th>
                                <th className="py-3 px-4 text-right text-dark-300 font-medium">توضیحات</th>
                              </tr>
                            </thead>
                            <tbody>
                              {requestsHistory.map((request) => {
                                const statusInfo = getStatusInfo(request.status);
                                const category = getCategoryById(request.category);
                                
                                return (
                                  <tr key={request.id} className="border-b border-gray-100 hover:bg-gray-50">
                                    <td className="py-4 px-4 text-dark-400">
                                      {formatDate(request.created_at)}
                                    </td>
                                    <td className="py-4 px-4 text-dark-400">
                                      {getCategoryName(request.category)}
                                    </td>
                                    <td className="py-4 px-4 font-medium">
                                      {category?.unit === "تومان" 
                                        ? formatCurrency(request.requested_amount)
                                        : `${request.requested_amount} ${category?.unit}`
                                      }
                                    </td>
                                    <td className="py-4 px-4">
                                      <span className={`px-3 py-1 rounded-full text-xs ${statusInfo.color}`}>
                                        {statusInfo.text}
                                      </span>
                                    </td>
                                    <td className="py-4 px-4 text-dark-400">
                                      {request.response_time ? formatDate(request.response_time) : '—'}
                                    </td>
                                    <td className="py-4 px-4 text-dark-400">
                                      {request.reason || '—'}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                
                {/* Sidebar - Right */}
                <div className="lg:col-span-1">
                  {/* Current Limits */}
                  <div className="bg-white rounded-2xl shadow-sm p-6 mb-6">
                    <h2 className="text-lg font-bold text-dark-500 mb-4 flex items-center">
                      <Calculator className="w-5 h-5 ml-2 text-primary" />
                      سقف‌های فعلی شما
                    </h2>
                    
                    <div className="space-y-4">
                      {limitCategories.map((category) => (
                        <div key={category.id} className="pb-3 border-b border-gray-100 last:border-0 last:pb-0">
                          <h3 className="font-medium text-dark-500 mb-1">{category.name}</h3>
                          <p className="text-dark-300 text-sm mb-2">{category.description}</p>
                          <div className="font-bold text-primary">
                            {category.unit === "تومان" 
                              ? formatCurrency(category.currentLimit)
                              : `${category.currentLimit} ${category.unit}`
                            }
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  {/* Info Box */}
                  <div className="bg-white rounded-2xl shadow-sm p-6">
                    <h2 className="text-lg font-bold text-dark-500 mb-4 flex items-center">
                      <Info className="w-5 h-5 ml-2 text-primary" />
                      راهنمای افزایش سقف
                    </h2>
                    
                    <div className="space-y-4 text-dark-400 text-sm">
                      <p>
                        برای افزایش سقف معاملات باید مراحل احراز هویت را تکمیل کرده باشید.
                      </p>
                      
                      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                        <h3 className="font-medium text-dark-500 mb-2">زمان بررسی درخواست</h3>
                        <div className="flex items-center">
                          <Clock className="w-5 h-5 ml-2 text-blue-500" />
                          <p>معمولاً بین ۲۴ تا ۴۸ ساعت کاری</p>
                        </div>
                      </div>
                      
                      <p>
                        شرایط تایید درخواست افزایش سقف:
                      </p>
                      
                      <ul className="space-y-2 pr-5">
                        <li className="relative">
                          <span className="absolute right-[-20px] top-2.5 w-2.5 h-2.5 rounded-full bg-primary"></span>
                          تکمیل کامل مدارک هویتی
                        </li>
                        <li className="relative">
                          <span className="absolute right-[-20px] top-2.5 w-2.5 h-2.5 rounded-full bg-primary"></span>
                          سابقه مثبت در معاملات
                        </li>
                        <li className="relative">
                          <span className="absolute right-[-20px] top-2.5 w-2.5 h-2.5 rounded-full bg-primary"></span>
                          تناسب درخواست با الگوی معاملات شما
                        </li>
                      </ul>
                      
                      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                        <h3 className="font-medium text-dark-500 mb-2">توجه</h3>
                        <p>هر کاربر مجاز به ثبت یک درخواست افزایش سقف در هر ۳۰ روز است.</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
