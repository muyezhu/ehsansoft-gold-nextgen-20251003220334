"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Package, Info, ShoppingCart, CheckCircle, AlertCircle, Loader2, ChevronDown, CircleCheck } from "lucide-react";
import { useSupabase } from "@/hooks/useSupabase";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";

// Package type
type GoldPackage = {
  id: string;
  name: string;
  description: string;
  goldAmount: number;
  priceDiscount: number;
  benefits: string[];
  popular?: boolean;
};

export default function PackagesPage() {
  const router = useRouter();
  const { supabase } = useSupabase();
  
  // States
  const [selectedPackage, setSelectedPackage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showBenefits, setShowBenefits] = useState<string | null>(null);
  
  // Toggle benefits display
  const toggleBenefits = (packageId: string) => {
    setShowBenefits(showBenefits === packageId ? null : packageId);
  };
  
  // Mock gold price
  const goldPricePerGram = 24500000; // تومان
  
  // Gold packages
  const packages: GoldPackage[] = [
    {
      id: "starter",
      name: "بسته مبتدی",
      description: "بسته مناسب برای شروع سرمایه‌گذاری در طلا",
      goldAmount: 0.5,
      priceDiscount: 2,
      benefits: [
        "0.5 گرم طلای 24 عیار",
        "2 درصد تخفیف نسبت به قیمت بازار",
        "امکان فروش بدون محدودیت زمانی",
        "گزارش عملکرد ماهانه"
      ]
    },
    {
      id: "standard",
      name: "بسته استاندارد",
      description: "بسته متعادل برای سرمایه‌گذاری با ارزش متوسط",
      goldAmount: 1,
      priceDiscount: 3,
      benefits: [
        "1 گرم طلای 24 عیار",
        "3 درصد تخفیف نسبت به قیمت بازار",
        "امکان فروش بدون محدودیت زمانی",
        "گزارش عملکرد ماهانه",
        "تحلیل بازار طلا (ماهانه)"
      ],
      popular: true
    },
    {
      id: "advanced",
      name: "بسته پیشرفته",
      description: "بسته ویژه برای سرمایه‌گذاران حرفه‌ای",
      goldAmount: 2,
      priceDiscount: 4,
      benefits: [
        "2 گرم طلای 24 عیار",
        "4 درصد تخفیف نسبت به قیمت بازار",
        "امکان فروش بدون محدودیت زمانی",
        "گزارش عملکرد هفتگی",
        "تحلیل بازار طلا (هفتگی)",
        "مشاوره اختصاصی سرمایه‌گذاری"
      ]
    },
    {
      id: "premium",
      name: "بسته پریمیوم",
      description: "بسته لوکس برای سرمایه‌گذاری استراتژیک",
      goldAmount: 5,
      priceDiscount: 5,
      benefits: [
        "5 گرم طلای 24 عیار",
        "5 درصد تخفیف نسبت به قیمت بازار",
        "امکان فروش بدون محدودیت زمانی",
        "گزارش عملکرد روزانه",
        "تحلیل بازار طلا (روزانه)",
        "مشاوره اختصاصی سرمایه‌گذاری",
        "اولویت در خرید طلای فیزیکی",
        "معافیت از کارمزد خرید و فروش تا سقف مشخص"
      ]
    }
  ];

  // Calculate prices
  const calculatePrice = (amount: number, discount: number): number => {
    const basePrice = amount * goldPricePerGram;
    const discountAmount = basePrice * (discount / 100);
    return basePrice - discountAmount;
  };

  // Format price
  const formatPrice = (price: number): string => {
    return new Intl.NumberFormat('fa-IR').format(Math.round(price)) + ' تومان';
  };

  // Handle purchase
  const handlePurchase = async (packageId: string) => {
    setSelectedPackage(packageId);
    const selectedPkg = packages.find(pkg => pkg.id === packageId);
    
    if (!selectedPkg) {
      setError('بسته انتخابی معتبر نیست');
      return;
    }
    
    try {
      setIsSubmitting(true);
      setError(null);
      
      // Check user is logged in
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        router.push('/account/login?redirect=/customer/quick/purchase/packages');
        return;
      }
      
      // Mock API call to purchase package
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      setSuccess(`بسته "${selectedPkg.name}" با موفقیت خریداری شد و به کیف پول طلای شما اضافه شد`);
      
      // Clear success message after some time
      setTimeout(() => {
        setSuccess(null);
        // Redirect to wallet
        router.push('/wallet/gold');
      }, 3000);
      
    } catch (err) {
      console.error('Error purchasing package:', err);
      setError('خطا در خرید بسته. لطفاً مجدداً تلاش کنید');
    } finally {
      setIsSubmitting(false);
      setSelectedPackage(null);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-6xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-bold text-dark-500">بسته‌های سرمایه‌گذاری طلا</h1>
              <Link href="/trading" className="text-primary flex items-center hover:underline">
                <ArrowLeft className="h-4 w-4 ml-1" />
                بازگشت به صفحه معاملات
              </Link>
            </div>
            
            {/* Introduction */}
            <div className="bg-white rounded-2xl shadow-sm p-6 mb-8">
              <div className="flex items-start">
                <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center ml-4 flex-shrink-0">
                  <Package className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-dark-500 mb-2">
                    بسته‌های خرید سریع طلا
                  </h2>
                  <p className="text-dark-400">
                    با خرید بسته‌های از پیش آماده شده، می‌توانید با تخفیف ویژه طلا خریداری کنید و از مزایای اختصاصی هر بسته بهره‌مند شوید.
                    بسته‌ها شامل مقادیر مختلف طلا با تخفیف‌های متفاوت هستند. سرمایه‌گذاری خود را با انتخاب بسته مناسب آغاز کنید.
                  </p>
                </div>
              </div>
            </div>
            
            {/* Error/Success Messages */}
            {error && (
              <div className="bg-red-50 text-red-600 p-4 rounded-lg flex items-center mb-6">
                <AlertCircle className="h-5 w-5 ml-2 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}
            
            {success && (
              <div className="bg-green-50 text-green-600 p-4 rounded-lg flex items-center mb-6">
                <CheckCircle className="h-5 w-5 ml-2 flex-shrink-0" />
                <span>{success}</span>
              </div>
            )}
            
            {/* Packages */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
              {packages.map((pkg) => {
                const price = calculatePrice(pkg.goldAmount, pkg.priceDiscount);
                const originalPrice = pkg.goldAmount * goldPricePerGram;
                
                return (
                  <div
                    key={pkg.id}
                    className={`bg-white rounded-2xl shadow-sm overflow-hidden border-2 relative ${
                      pkg.popular ? 'border-primary' : 'border-transparent'
                    }`}
                  >
                    {pkg.popular && (
                      <div className="absolute top-0 right-0 bg-primary text-white text-xs py-1 px-3 rounded-bl-lg">
                        محبوب‌ترین
                      </div>
                    )}
                    
                    <div className="p-6">
                      <h3 className="text-xl font-bold text-dark-500 mb-2">{pkg.name}</h3>
                      <p className="text-dark-400 text-sm mb-4">{pkg.description}</p>
                      
                      <div className="mb-6">
                        <div className="text-3xl font-bold text-dark-500 mb-1">
                          {pkg.goldAmount} <span className="text-base">گرم طلا</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-lg font-bold text-primary">{formatPrice(price)}</span>
                          <span className="text-dark-300 text-sm line-through">{formatPrice(originalPrice)}</span>
                        </div>
                        <div className="text-green-600 text-sm font-medium">
                          {pkg.priceDiscount}٪ تخفیف
                        </div>
                      </div>
                      
                      <button
                        onClick={() => toggleBenefits(pkg.id)}
                        className="w-full flex items-center justify-between p-2 mb-4 text-dark-500 text-sm hover:bg-gray-50 rounded-lg"
                      >
                        <span className="flex items-center">
                          <Info className="h-4 w-4 ml-1 text-dark-400" />
                          مشاهده مزایا
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 text-dark-400 transition-transform ${
                            showBenefits === pkg.id ? "transform rotate-180" : ""
                          }`}
                        />
                      </button>
                      
                      {showBenefits === pkg.id && (
                        <div className="mb-4 bg-gray-50 p-3 rounded-lg">
                          <ul className="space-y-2">
                            {pkg.benefits.map((benefit, index) => (
                              <li key={index} className="flex items-start text-sm">
                                <CircleCheck className="h-4 w-4 text-primary mt-0.5 ml-2 flex-shrink-0" />
                                <span className="text-dark-500">{benefit}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      
                      <button
                        onClick={() => handlePurchase(pkg.id)}
                        disabled={isSubmitting && selectedPackage === pkg.id}
                        className={`w-full bg-primary text-white rounded-xl py-3 px-6 font-medium flex items-center justify-center ${
                          isSubmitting && selectedPackage === pkg.id ? 'opacity-70' : 'hover:bg-primary-dark'
                        }`}
                      >
                        {isSubmitting && selectedPackage === pkg.id ? (
                          <>
                            <Loader2 className="h-5 w-5 ml-2 animate-spin" />
                            در حال پردازش...
                          </>
                        ) : (
                          <>
                            <ShoppingCart className="h-5 w-5 ml-2" />
                            خرید بسته
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            
            {/* Additional Info */}
            <div className="bg-gray-100 rounded-2xl p-6">
              <h3 className="text-lg font-bold text-dark-500 mb-4">
                مزایای خرید بسته‌های سرمایه‌گذاری
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white rounded-xl p-4">
                  <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-3">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <h4 className="font-bold text-dark-500 mb-2">تخفیف ویژه قیمت</h4>
                  <p className="text-dark-400 text-sm">
                    با خرید بسته‌های سرمایه‌گذاری از تخفیف ویژه نسبت به قیمت بازار بهره‌مند شوید.
                  </p>
                </div>
                
                <div className="bg-white rounded-xl p-4">
                  <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-3">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                    </svg>
                  </div>
                  <h4 className="font-bold text-dark-500 mb-2">خدمات اختصاصی</h4>
                  <p className="text-dark-400 text-sm">
                    دسترسی به خدمات ویژه مانند تحلیل‌های بازار، مشاوره اختصاصی و گزارش‌های عملکرد.
                  </p>
                </div>
                
                <div className="bg-white rounded-xl p-4">
                  <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-3">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <h4 className="font-bold text-dark-500 mb-2">سرعت و سادگی</h4>
                  <p className="text-dark-400 text-sm">
                    با یک کلیک مقدار مشخصی طلا را با قیمت مناسب خریداری کنید، بدون نیاز به تصمیم‌گیری پیچیده.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
