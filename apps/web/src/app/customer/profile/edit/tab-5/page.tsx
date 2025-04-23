"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSupabase } from "../../../../../../hooks/useSupabase";
import { ArrowLeft, Loader2, Bell, Check, Sun, Moon, CircleSlash, Globe, Languages, DollarSign, Gauge, ChevronDown, AlertCircle } from "lucide-react";
import Link from "next/link";
import Navbar from "../../../../../../components/Navbar";
import Sidebar from "../../../../../../components/Sidebar";

// User preferences type
type UserPreferences = {
  language: "fa" | "en";
  theme: "light" | "dark" | "system";
  currency: "irt" | "usd" | "eur";
  gold_unit: "gram" | "mithqal";
  notifications: {
    email: boolean;
    push: boolean;
    sms: boolean;
    price_alerts: boolean;
    marketing: boolean;
    security: boolean;
  };
  display: {
    chart_default_range: "1d" | "1w" | "1m" | "3m" | "6m" | "1y" | "all";
    show_portfolio_value: boolean;
    decimal_places: 2 | 4 | 6;
  };
};

export default function ProfilePreferencesTab() {
  const router = useRouter();
  const { supabase } = useSupabase();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  // User preferences
  const [preferences, setPreferences] = useState<UserPreferences>({
    language: "fa",
    theme: "light",
    currency: "irt",
    gold_unit: "gram",
    notifications: {
      email: true,
      push: true,
      sms: true,
      price_alerts: true,
      marketing: false,
      security: true
    },
    display: {
      chart_default_range: "1m",
      show_portfolio_value: true,
      decimal_places: 4
    }
  });
  
  // Load user preferences
  useEffect(() => {
    async function loadPreferences() {
      try {
        setIsLoading(true);
        
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session) {
          router.push('/account/login');
          return;
        }
        
        // In production, fetch from Supabase
        // const { data, error } = await supabase
        //   .from('user_preferences')
        //   .select('*')
        //   .eq('user_id', session.user.id)
        //   .single();
        
        // if (data) {
        //   setPreferences(data.preferences);
        // }
        
        // For development, using mock data
        setTimeout(() => {
          setIsLoading(false);
        }, 500);
      } catch (err) {
        console.error('Error loading preferences:', err);
        setError('خطا در بارگذاری تنظیمات');
        setIsLoading(false);
      }
    }
    
    loadPreferences();
  }, [supabase, router]);
  
  // Handle language change
  const handleLanguageChange = (language: "fa" | "en") => {
    setPreferences(prev => ({
      ...prev,
      language
    }));
  };
  
  // Handle theme change
  const handleThemeChange = (theme: "light" | "dark" | "system") => {
    setPreferences(prev => ({
      ...prev,
      theme
    }));
  };
  
  // Handle currency change
  const handleCurrencyChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const currency = e.target.value as "irt" | "usd" | "eur";
    setPreferences(prev => ({
      ...prev,
      currency
    }));
  };
  
  // Handle gold unit change
  const handleGoldUnitChange = (gold_unit: "gram" | "mithqal") => {
    setPreferences(prev => ({
      ...prev,
      gold_unit
    }));
  };
  
  // Handle notification toggle
  const handleNotificationToggle = (key: keyof UserPreferences["notifications"]) => {
    setPreferences(prev => ({
      ...prev,
      notifications: {
        ...prev.notifications,
        [key]: !prev.notifications[key]
      }
    }));
  };
  
  // Handle display option change
  const handleDisplayOptionChange = (key: keyof UserPreferences["display"], value: any) => {
    setPreferences(prev => ({
      ...prev,
      display: {
        ...prev.display,
        [key]: value
      }
    }));
  };
  
  // Handle save preferences
  const handleSavePreferences = async () => {
    setIsSaving(true);
    setError(null);
    setSuccess(null);
    
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        router.push('/account/login');
        return;
      }
      
      // In production, update in Supabase
      // const { error } = await supabase
      //   .from('user_preferences')
      //   .upsert({
      //     user_id: session.user.id,
      //     preferences: preferences,
      //     updated_at: new Date().toISOString()
      //   });
      
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setSuccess('تنظیمات با موفقیت ذخیره شد');
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setSuccess(null);
      }, 3000);
    } catch (err) {
      console.error('Error saving preferences:', err);
      setError('خطا در ذخیره تنظیمات');
    } finally {
      setIsSaving(false);
    }
  };
  
  // Format chart range label
  const formatChartRange = (range: string): string => {
    switch (range) {
      case "1d":
        return "یک روز";
      case "1w":
        return "یک هفته";
      case "1m":
        return "یک ماه";
      case "3m":
        return "سه ماه";
      case "6m":
        return "شش ماه";
      case "1y":
        return "یک سال";
      case "all":
        return "تمام دوره‌ها";
      default:
        return range;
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
              <h1 className="text-2xl font-bold text-dark-500">تنظیمات نمایش</h1>
              <Link href="/customer/profile/edit" className="text-primary flex items-center hover:underline">
                <ArrowLeft className="h-4 w-4 ml-1" />
                بازگشت به پروفایل
              </Link>
            </div>
            
            {isLoading ? (
              <div className="flex justify-center items-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : (
              <div className="space-y-8">
                {error && (
                  <div className="bg-red-50 text-red-600 p-4 rounded-lg flex items-center">
                    <AlertCircle className="h-5 w-5 ml-2" />
                    {error}
                  </div>
                )}
                
                {success && (
                  <div className="bg-green-50 text-green-600 p-4 rounded-lg flex items-center">
                    <Check className="h-5 w-5 ml-2" />
                    {success}
                  </div>
                )}
                
                {/* Language and Theme Section */}
                <div className="bg-white rounded-2xl shadow-sm p-6">
                  <div className="flex items-center mb-4">
                    <Globe className="text-primary w-6 h-6 ml-2" />
                    <h2 className="text-lg font-bold text-dark-500">زبان و ظاهر</h2>
                  </div>
                  
                  <div className="space-y-6">
                    {/* Language Selection */}
                    <div>
                      <h3 className="font-medium mb-4 text-dark-500">زبان برنامه</h3>
                      <div className="flex flex-wrap gap-3">
                        <button
                          onClick={() => handleLanguageChange("fa")}
                          className={`px-4 py-2 rounded-xl flex items-center ${
                            preferences.language === "fa"
                              ? "bg-primary text-white"
                              : "bg-white border border-gray-300 text-dark-400"
                          }`}
                        >
                          <Languages className="w-4 h-4 ml-2" />
                          فارسی
                        </button>
                        <button
                          onClick={() => handleLanguageChange("en")}
                          className={`px-4 py-2 rounded-xl flex items-center ${
                            preferences.language === "en"
                              ? "bg-primary text-white"
                              : "bg-white border border-gray-300 text-dark-400"
                          }`}
                        >
                          <Languages className="w-4 h-4 ml-2" />
                          English
                        </button>
                      </div>
                    </div>
                    
                    {/* Theme Selection */}
                    <div className="pt-4 border-t border-gray-100">
                      <h3 className="font-medium mb-4 text-dark-500">حالت نمایش</h3>
                      <div className="flex flex-wrap gap-3">
                        <button
                          onClick={() => handleThemeChange("light")}
                          className={`px-4 py-2 rounded-xl flex items-center ${
                            preferences.theme === "light"
                              ? "bg-primary text-white"
                              : "bg-white border border-gray-300 text-dark-400"
                          }`}
                        >
                          <Sun className="w-4 h-4 ml-2" />
                          روشن
                        </button>
                        <button
                          onClick={() => handleThemeChange("dark")}
                          className={`px-4 py-2 rounded-xl flex items-center ${
                            preferences.theme === "dark"
                              ? "bg-primary text-white"
                              : "bg-white border border-gray-300 text-dark-400"
                          }`}
                        >
                          <Moon className="w-4 h-4 ml-2" />
                          تیره
                        </button>
                        <button
                          onClick={() => handleThemeChange("system")}
                          className={`px-4 py-2 rounded-xl flex items-center ${
                            preferences.theme === "system"
                              ? "bg-primary text-white"
                              : "bg-white border border-gray-300 text-dark-400"
                          }`}
                        >
                          <CircleSlash className="w-4 h-4 ml-2" />
                          سیستم
                        </button>
                      </div>
                      <p className="text-xs text-dark-300 mt-2">
                        با انتخاب گزینه سیستم، نمایش برنامه بر اساس تنظیمات دستگاه شما تغییر می‌کند.
                      </p>
                    </div>
                  </div>
                </div>
                
                {/* Display Preferences Section */}
                <div className="bg-white rounded-2xl shadow-sm p-6">
                  <div className="flex items-center mb-6">
                    <Gauge className="text-primary w-6 h-6 ml-2" />
                    <h2 className="text-lg font-bold text-dark-500">تنظیمات نمایش</h2>
                  </div>
                  
                  <div className="space-y-6">
                    {/* Currency */}
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-medium text-dark-500">واحد پول پیش‌فرض</h3>
                        <p className="text-dark-300 text-sm">واحد پولی که برای نمایش قیمت‌ها استفاده می‌شود</p>
                      </div>
                      <div className="relative">
                        <select
                          value={preferences.currency}
                          onChange={handleCurrencyChange}
                          className="appearance-none bg-white border border-gray-300 text-dark-500 rounded-xl pl-8 pr-4 py-2 focus:outline-none"
                        >
                          <option value="irt">تومان (IRT)</option>
                          <option value="usd">دلار (USD)</option>
                          <option value="eur">یورو (EUR)</option>
                        </select>
                        <div className="absolute left-2 top-1/2 transform -translate-y-1/2 pointer-events-none">
                          <ChevronDown className="h-4 w-4 text-dark-300" />
                        </div>
                      </div>
                    </div>
                    
                    {/* Gold Unit */}
                    <div className="pt-4 border-t border-gray-100">
                      <h3 className="font-medium text-dark-500 mb-3">واحد طلا</h3>
                      <div className="flex gap-3">
                        <button
                          onClick={() => handleGoldUnitChange("gram")}
                          className={`px-4 py-2 rounded-xl flex items-center ${
                            preferences.gold_unit === "gram"
                              ? "bg-primary text-white"
                              : "bg-white border border-gray-300 text-dark-400"
                          }`}
                        >
                          گرم
                        </button>
                        <button
                          onClick={() => handleGoldUnitChange("mithqal")}
                          className={`px-4 py-2 rounded-xl flex items-center ${
                            preferences.gold_unit === "mithqal"
                              ? "bg-primary text-white"
                              : "bg-white border border-gray-300 text-dark-400"
                          }`}
                        >
                          مثقال
                        </button>
                      </div>
                      <p className="text-xs text-dark-300 mt-2">
                        هر مثقال معادل 4.608 گرم می‌باشد.
                      </p>
                    </div>
                    
                    {/* Default Chart Range */}
                    <div className="pt-4 border-t border-gray-100">
                      <h3 className="font-medium text-dark-500 mb-3">بازه زمانی پیش‌فرض نمودار</h3>
                      <div className="flex flex-wrap gap-2">
                        {["1d", "1w", "1m", "3m", "6m", "1y", "all"].map((range) => (
                          <button
                            key={range}
                            onClick={() => handleDisplayOptionChange("chart_default_range", range)}
                            className={`px-3 py-1 rounded-lg text-sm ${
                              preferences.display.chart_default_range === range
                                ? "bg-primary text-white"
                                : "bg-white border border-gray-300 text-dark-400"
                            }`}
                          >
                            {formatChartRange(range)}
                          </button>
                        ))}
                      </div>
                    </div>
                    
                    {/* Portfolio Visibility */}
                    <div className="pt-4 border-t border-gray-100">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-medium text-dark-500">نمایش ارزش پورتفولیو</h3>
                          <p className="text-dark-300 text-sm">نمایش یا عدم نمایش ارزش کل پورتفولیو در داشبورد</p>
                        </div>
                        <div>
                          <label className="inline-flex items-center cursor-pointer">
                            <input 
                              type="checkbox" 
                              className="sr-only" 
                              checked={preferences.display.show_portfolio_value}
                              onChange={() => handleDisplayOptionChange("show_portfolio_value", !preferences.display.show_portfolio_value)}
                            />
                            <div className={`relative w-11 h-6 rounded-full transition ${
                              preferences.display.show_portfolio_value ? 'bg-primary' : 'bg-gray-300'
                            }`}>
                              <div className={`absolute w-4 h-4 bg-white rounded-full transition transform ${
                                preferences.display.show_portfolio_value ? 'translate-x-6 rtl:-translate-x-6' : 'translate-x-1 rtl:-translate-x-1'
                              } top-1 left-0`}></div>
                            </div>
                          </label>
                        </div>
                      </div>
                    </div>
                    
                    {/* Decimal Places */}
                    <div className="pt-4 border-t border-gray-100">
                      <h3 className="font-medium text-dark-500 mb-3">تعداد ارقام اعشار</h3>
                      <div className="flex gap-3">
                        {[2, 4, 6].map((decimal) => (
                          <button
                            key={decimal}
                            onClick={() => handleDisplayOptionChange("decimal_places", decimal)}
                            className={`px-4 py-2 rounded-xl ${
                              preferences.display.decimal_places === decimal
                                ? "bg-primary text-white"
                                : "bg-white border border-gray-300 text-dark-400"
                            }`}
                          >
                            {decimal} رقم
                          </button>
                        ))}
                      </div>
                      <p className="text-xs text-dark-300 mt-2">
                        تعداد ارقام اعشار برای نمایش مقادیر در سراسر برنامه
                      </p>
                    </div>
                  </div>
                </div>
                
                {/* Notification Preferences Section */}
                <div className="bg-white rounded-2xl shadow-sm p-6">
                  <div className="flex items-center mb-6">
                    <Bell className="text-primary w-6 h-6 ml-2" />
                    <h2 className="text-lg font-bold text-dark-500">تنظیمات اعلان‌ها</h2>
                  </div>
                  
                  <div className="space-y-6">
                    {/* Notification Channels */}
                    <div>
                      <h3 className="font-medium text-dark-500 mb-4">کانال‌های اعلان</h3>
                      
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="text-dark-500">اعلان‌های ایمیلی</h4>
                            <p className="text-dark-300 text-sm">دریافت اعلان‌ها از طریق ایمیل</p>
                          </div>
                          <div>
                            <label className="inline-flex items-center cursor-pointer">
                              <input 
                                type="checkbox" 
                                className="sr-only" 
                                checked={preferences.notifications.email}
                                onChange={() => handleNotificationToggle("email")}
                              />
                              <div className={`relative w-11 h-6 rounded-full transition ${
                                preferences.notifications.email ? 'bg-primary' : 'bg-gray-300'
                              }`}>
                                <div className={`absolute w-4 h-4 bg-white rounded-full transition transform ${
                                  preferences.notifications.email ? 'translate-x-6 rtl:-translate-x-6' : 'translate-x-1 rtl:-translate-x-1'
                                } top-1 left-0`}></div>
                              </div>
                            </label>
                          </div>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="text-dark-500">اعلان‌های پیامکی</h4>
                            <p className="text-dark-300 text-sm">دریافت اعلان‌ها از طریق پیامک</p>
                          </div>
                          <div>
                            <label className="inline-flex items-center cursor-pointer">
                              <input 
                                type="checkbox" 
                                className="sr-only" 
                                checked={preferences.notifications.sms}
                                onChange={() => handleNotificationToggle("sms")}
                              />
                              <div className={`relative w-11 h-6 rounded-full transition ${
                                preferences.notifications.sms ? 'bg-primary' : 'bg-gray-300'
                              }`}>
                                <div className={`absolute w-4 h-4 bg-white rounded-full transition transform ${
                                  preferences.notifications.sms ? 'translate-x-6 rtl:-translate-x-6' : 'translate-x-1 rtl:-translate-x-1'
                                } top-1 left-0`}></div>
                              </div>
                            </label>
                          </div>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="text-dark-500">اعلان‌های برنامه</h4>
                            <p className="text-dark-300 text-sm">دریافت اعلان‌های درون برنامه‌ای</p>
                          </div>
                          <div>
                            <label className="inline-flex items-center cursor-pointer">
                              <input 
                                type="checkbox" 
                                className="sr-only" 
                                checked={preferences.notifications.push}
                                onChange={() => handleNotificationToggle("push")}
                              />
                              <div className={`relative w-11 h-6 rounded-full transition ${
                                preferences.notifications.push ? 'bg-primary' : 'bg-gray-300'
                              }`}>
                                <div className={`absolute w-4 h-4 bg-white rounded-full transition transform ${
                                  preferences.notifications.push ? 'translate-x-6 rtl:-translate-x-6' : 'translate-x-1 rtl:-translate-x-1'
                                } top-1 left-0`}></div>
                              </div>
                            </label>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    {/* Notification Types */}
                    <div className="pt-4 border-t border-gray-100">
                      <h3 className="font-medium text-dark-500 mb-4">انواع اعلان‌ها</h3>
                      
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="text-dark-500">هشدار قیمت</h4>
                            <p className="text-dark-300 text-sm">اعلان تغییرات قیمت طلا و ارز</p>
                          </div>
                          <div>
                            <label className="inline-flex items-center cursor-pointer">
                              <input 
                                type="checkbox" 
                                className="sr-only" 
                                checked={preferences.notifications.price_alerts}
                                onChange={() => handleNotificationToggle("price_alerts")}
                              />
                              <div className={`relative w-11 h-6 rounded-full transition ${
                                preferences.notifications.price_alerts ? 'bg-primary' : 'bg-gray-300'
                              }`}>
                                <div className={`absolute w-4 h-4 bg-white rounded-full transition transform ${
                                  preferences.notifications.price_alerts ? 'translate-x-6 rtl:-translate-x-6' : 'translate-x-1 rtl:-translate-x-1'
                                } top-1 left-0`}></div>
                              </div>
                            </label>
                          </div>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="text-dark-500">اخبار و بازاریابی</h4>
                            <p className="text-dark-300 text-sm">اخبار، پیشنهادات و تخفیف‌های ویژه</p>
                          </div>
                          <div>
                            <label className="inline-flex items-center cursor-pointer">
                              <input 
                                type="checkbox" 
                                className="sr-only" 
                                checked={preferences.notifications.marketing}
                                onChange={() => handleNotificationToggle("marketing")}
                              />
                              <div className={`relative w-11 h-6 rounded-full transition ${
                                preferences.notifications.marketing ? 'bg-primary' : 'bg-gray-300'
                              }`}>
                                <div className={`absolute w-4 h-4 bg-white rounded-full transition transform ${
                                  preferences.notifications.marketing ? 'translate-x-6 rtl:-translate-x-6' : 'translate-x-1 rtl:-translate-x-1'
                                } top-1 left-0`}></div>
                              </div>
                            </label>
                          </div>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="text-dark-500">امنیت حساب</h4>
                            <p className="text-dark-300 text-sm">اعلان‌های مربوط به امنیت و ورود به حساب</p>
                          </div>
                          <div>
                            <label className="inline-flex items-center cursor-pointer">
                              <input 
                                type="checkbox" 
                                className="sr-only" 
                                checked={preferences.notifications.security}
                                onChange={() => handleNotificationToggle("security")}
                              />
                              <div className={`relative w-11 h-6 rounded-full transition ${
                                preferences.notifications.security ? 'bg-primary' : 'bg-gray-300'
                              }`}>
                                <div className={`absolute w-4 h-4 bg-white rounded-full transition transform ${
                                  preferences.notifications.security ? 'translate-x-6 rtl:-translate-x-6' : 'translate-x-1 rtl:-translate-x-1'
                                } top-1 left-0`}></div>
                              </div>
                            </label>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Save Button */}
                <div className="flex justify-end">
                  <button
                    onClick={handleSavePreferences}
                    disabled={isSaving}
                    className="bg-primary text-white rounded-xl py-3 px-8 flex items-center"
                  >
                    {isSaving ? (
                      <>
                        <Loader2 className="h-5 w-5 ml-2 animate-spin" />
                        در حال ذخیره...
                      </>
                    ) : (
                      "ذخیره تنظیمات"
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
