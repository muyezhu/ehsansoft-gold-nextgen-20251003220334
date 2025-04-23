"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSupabase } from "../../../../hooks/useSupabase";
import Navbar from "../../../../components/Navbar";
import Sidebar from "../../../../components/Sidebar";
import { User, Shield, Settings, CreditCard, Bell, ArrowLeft, Loader2, Camera, Check, Plus } from "lucide-react";

export default function CustomerProfileEdit() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("personal");
  const { supabase } = useSupabase();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  // User profile data
  const [profile, setProfile] = useState({
    full_name: "",
    email: "",
    phone: "",
    national_id: "",
    address: "",
    postal_code: "",
    avatar_url: ""
  });
  
  // Load user profile data
  useEffect(() => {
    async function loadProfile() {
      try {
        setIsLoading(true);
        
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session) {
          router.push('/account/login');
          return;
        }
        
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single();
          
        if (error) throw error;
        
        if (data) {
          setProfile({
            full_name: data.full_name || "",
            email: data.email || "",
            phone: data.phone || "",
            national_id: data.national_id || "",
            address: data.address || "",
            postal_code: data.postal_code || "",
            avatar_url: data.avatar_url || ""
          });
        }
      } catch (err) {
        console.error('Error loading profile:', err);
        setError('خطا در بارگذاری اطلاعات پروفایل');
      } finally {
        setIsLoading(false);
      }
    }
    
    loadProfile();
  }, [supabase, router]);
  
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setProfile(prev => ({ ...prev, [name]: value }));
  };
  
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    setSuccess(null);
    
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        router.push('/account/login');
        return;
      }
      
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: profile.full_name,
          email: profile.email,
          national_id: profile.national_id,
          address: profile.address,
          postal_code: profile.postal_code,
          updated_at: new Date().toISOString()
        })
        .eq('id', session.user.id);
      
      if (error) throw error;
      
      setSuccess('اطلاعات پروفایل با موفقیت بروزرسانی شد');
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setSuccess(null);
      }, 3000);
    } catch (err) {
      console.error('Error updating profile:', err);
      setError('خطا در بروزرسانی اطلاعات پروفایل');
    } finally {
      setIsSaving(false);
    }
  };
  
  const profileTabs = [
    { id: "personal", label: "اطلاعات شخصی", icon: <User className="h-5 w-5 ml-2" /> },
    { id: "security", label: "امنیت", icon: <Shield className="h-5 w-5 ml-2" /> },
    { id: "preferences", label: "تنظیمات", icon: <Settings className="h-5 w-5 ml-2" /> },
    { id: "payment", label: "روش های پرداخت", icon: <CreditCard className="h-5 w-5 ml-2" /> },
    { id: "notifications", label: "اعلان ها", icon: <Bell className="h-5 w-5 ml-2" /> }
  ];
  
  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-6xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-bold text-dark-500">مدیریت پروفایل</h1>
              <Link href="/dashboard" className="text-primary flex items-center hover:underline">
                <ArrowLeft className="h-4 w-4 ml-1" />
                بازگشت به داشبورد
              </Link>
            </div>
            
            {/* Tabs */}
            <div className="bg-white rounded-2xl shadow-sm overflow-hidden mb-6">
              <div className="flex overflow-x-auto scrollbar-hide border-b border-gray-200">
                {profileTabs.map((tab) => (
                  <button
                    key={tab.id}
                    className={`flex items-center px-6 py-4 font-medium whitespace-nowrap border-b-2 ${
                      activeTab === tab.id 
                        ? 'border-primary text-primary'
                        : 'border-transparent text-dark-300 hover:text-dark-500'
                    }`}
                    onClick={() => setActiveTab(tab.id)}
                  >
                    {tab.icon}
                    {tab.label}
                  </button>
                ))}
              </div>
              
              {/* Tab Content */}
              <div className="p-6">
                {isLoading ? (
                  <div className="flex items-center justify-center p-12">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : (
                  <>
                    {error && (
                      <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-6">
                        {error}
                      </div>
                    )}
                    
                    {success && (
                      <div className="bg-green-50 text-green-600 p-4 rounded-lg mb-6 flex items-center">
                        <Check className="h-5 w-5 ml-2" />
                        {success}
                      </div>
                    )}
                    
                    {/* Personal Information Tab */}
                    {activeTab === "personal" && (
                      <form onSubmit={handleSaveProfile}>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {/* Avatar Upload */}
                          <div className="md:col-span-2 flex flex-col items-center mb-6">
                            <div className="relative mb-4">
                              <div className="w-24 h-24 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden">
                                {profile.avatar_url ? (
                                  <img 
                                    src={profile.avatar_url} 
                                    alt="Avatar" 
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <User className="h-12 w-12 text-gray-400" />
                                )}
                              </div>
                              <button 
                                type="button"
                                className="absolute bottom-0 right-0 bg-primary text-white p-2 rounded-full"
                              >
                                <Camera className="h-4 w-4" />
                              </button>
                            </div>
                            <p className="text-dark-300 text-sm">تصویر پروفایل (اختیاری)</p>
                          </div>
                          
                          {/* Name */}
                          <div>
                            <label htmlFor="full_name" className="block text-dark-500 mb-2">
                              نام و نام خانوادگی
                            </label>
                            <input
                              id="full_name"
                              name="full_name"
                              type="text"
                              value={profile.full_name}
                              onChange={handleInputChange}
                              className="bg-white w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none text-dark-400"
                            />
                          </div>
                          
                          {/* Phone (Read-only) */}
                          <div>
                            <label htmlFor="phone" className="block text-dark-500 mb-2">
                              شماره موبایل
                            </label>
                            <input
                              id="phone"
                              name="phone"
                              type="text"
                              value={profile.phone}
                              readOnly
                              className="bg-gray-50 w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none text-dark-400"
                            />
                            <p className="text-xs text-dark-300 mt-1">شماره موبایل قابل تغییر نیست</p>
                          </div>
                          
                          {/* Email */}
                          <div>
                            <label htmlFor="email" className="block text-dark-500 mb-2">
                              ایمیل
                            </label>
                            <input
                              id="email"
                              name="email"
                              type="email"
                              value={profile.email}
                              onChange={handleInputChange}
                              className="bg-white w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none text-dark-400"
                            />
                          </div>
                          
                          {/* National ID */}
                          <div>
                            <label htmlFor="national_id" className="block text-dark-500 mb-2">
                              کد ملی
                            </label>
                            <input
                              id="national_id"
                              name="national_id"
                              type="text"
                              value={profile.national_id}
                              onChange={handleInputChange}
                              className="bg-white w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none text-dark-400"
                            />
                          </div>
                          
                          {/* Address */}
                          <div className="md:col-span-2">
                            <label htmlFor="address" className="block text-dark-500 mb-2">
                              آدرس
                            </label>
                            <input
                              id="address"
                              name="address"
                              type="text"
                              value={profile.address}
                              onChange={handleInputChange}
                              className="bg-white w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none text-dark-400"
                            />
                          </div>
                          
                          {/* Postal Code */}
                          <div>
                            <label htmlFor="postal_code" className="block text-dark-500 mb-2">
                              کد پستی
                            </label>
                            <input
                              id="postal_code"
                              name="postal_code"
                              type="text"
                              value={profile.postal_code}
                              onChange={handleInputChange}
                              className="bg-white w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none text-dark-400"
                            />
                          </div>
                        </div>
                        
                        <div className="flex justify-end mt-8">
                          <button
                            type="submit"
                            disabled={isSaving}
                            className="bg-primary text-white rounded-xl py-3 px-6 flex items-center"
                          >
                            {isSaving ? (
                              <>
                                <Loader2 className="h-5 w-5 ml-2 animate-spin" />
                                در حال ذخیره...
                              </>
                            ) : (
                              "ذخیره تغییرات"
                            )}
                          </button>
                        </div>
                      </form>
                    )}
                    
                    {/* Security Tab */}
                    {activeTab === "security" && (
                      <div>
                        <h2 className="text-lg font-bold mb-6">امنیت حساب کاربری</h2>
                        
                        <div className="space-y-4 mb-8">
                          <div className="p-4 border border-gray-200 rounded-xl">
                            <h3 className="font-medium mb-2">تغییر رمز عبور</h3>
                            <p className="text-dark-300 text-sm mb-4">رمز عبور خود را به صورت دوره‌ای تغییر دهید تا امنیت حساب شما حفظ شود.</p>
                            <Link href="/forget/password" className="text-primary hover:underline">
                              تغییر رمز عبور
                            </Link>
                          </div>
                          
                          <div className="p-4 border border-gray-200 rounded-xl">
                            <h3 className="font-medium mb-2">احراز هویت دو مرحله‌ای</h3>
                            <p className="text-dark-300 text-sm mb-4">با فعال‌سازی این قابلیت، برای ورود به حساب خود نیاز به وارد کردن کد یکبار مصرف خواهید داشت.</p>
                            <button className="bg-white border border-primary text-primary rounded-lg px-4 py-2">
                              فعال‌سازی
                            </button>
                          </div>
                          
                          <div className="p-4 border border-gray-200 rounded-xl">
                            <h3 className="font-medium mb-2">دستگاه‌های متصل</h3>
                            <p className="text-dark-300 text-sm mb-4">لیست دستگاه‌هایی که با حساب کاربری شما فعال هستند.</p>
                            <button className="text-primary hover:underline">
                              مشاهده دستگاه‌ها
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {/* Preferences Tab */}
                    {activeTab === "preferences" && (
                      <div>
                        <h2 className="text-lg font-bold mb-6">تنظیمات و ترجیحات</h2>
                        
                        <div className="space-y-6">
                          <div>
                            <h3 className="font-medium mb-4">تنظیمات زبان</h3>
                            <div className="flex items-center space-x-4 space-x-reverse">
                              <button className="bg-primary text-white px-4 py-2 rounded-lg">فارسی</button>
                              <button className="bg-white border border-gray-300 px-4 py-2 rounded-lg">English</button>
                            </div>
                          </div>
                          
                          <div>
                            <h3 className="font-medium mb-4">حالت نمایش</h3>
                            <div className="flex items-center space-x-4 space-x-reverse">
                              <button className="bg-primary text-white px-4 py-2 rounded-lg">روشن</button>
                              <button className="bg-white border border-gray-300 px-4 py-2 rounded-lg">تیره</button>
                              <button className="bg-white border border-gray-300 px-4 py-2 rounded-lg">سیستم</button>
                            </div>
                          </div>
                          
                          <div className="pt-6 border-t border-gray-200">
                            <h3 className="font-medium mb-4">تنظیمات پیش‌فرض</h3>
                            
                            <div className="space-y-4">
                              <div className="flex items-center justify-between">
                                <div>
                                  <p className="font-medium">واحد پول پیش‌فرض</p>
                                  <p className="text-dark-300 text-sm">واحد پولی که برای نمایش قیمت‌ها استفاده می‌شود</p>
                                </div>
                                <select className="bg-white border border-gray-300 rounded-lg px-3 py-2">
                                  <option>تومان</option>
                                  <option>دلار</option>
                                  <option>یورو</option>
                                </select>
                              </div>
                              
                              <div className="flex items-center justify-between">
                                <div>
                                  <p className="font-medium">نمایش مقادیر طلا</p>
                                  <p className="text-dark-300 text-sm">واحد نمایش مقادیر طلا</p>
                                </div>
                                <select className="bg-white border border-gray-300 rounded-lg px-3 py-2">
                                  <option>گرم</option>
                                  <option>مثقال</option>
                                </select>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {/* Payment Methods Tab */}
                    {activeTab === "payment" && (
                      <div>
                        <h2 className="text-lg font-bold mb-6">روش‌های پرداخت</h2>
                        
                        <div className="space-y-6">
                          <div>
                            <div className="flex justify-between items-center mb-4">
                              <h3 className="font-medium">کارت‌های بانکی</h3>
                              <button className="text-primary hover:underline flex items-center">
                                <Plus className="h-4 w-4 ml-1" />
                                افزودن کارت جدید
                              </button>
                            </div>
                            
                            <div className="space-y-3">
                              <div className="border border-gray-200 rounded-xl p-4 flex justify-between items-center">
                                <div className="flex items-center">
                                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center ml-3">
                                    <CreditCard className="h-5 w-5 text-blue-600" />
                                  </div>
                                  <div>
                                    <p className="font-medium">بانک ملت</p>
                                    <p className="text-dark-300 text-sm">۶۱۰۴-۳۳۷۸-۴۴۱۲-۸۸۷۶</p>
                                  </div>
                                </div>
                                <div className="flex space-x-2 space-x-reverse">
                                  <button className="text-dark-300 hover:text-primary p-2">
                                    <Settings className="h-5 w-5" />
                                  </button>
                                </div>
                              </div>
                              
                              <div className="border border-gray-200 rounded-xl p-4 flex justify-between items-center">
                                <div className="flex items-center">
                                  <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center ml-3">
                                    <CreditCard className="h-5 w-5 text-purple-600" />
                                  </div>
                                  <div>
                                    <p className="font-medium">بانک سامان</p>
                                    <p className="text-dark-300 text-sm">۶۲۱۹-۸۶۱۰-۳۴۵۲-۵۵۹۰</p>
                                  </div>
                                </div>
                                <div className="flex space-x-2 space-x-reverse">
                                  <button className="text-dark-300 hover:text-primary p-2">
                                    <Settings className="h-5 w-5" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {/* Notifications Tab */}
                    {activeTab === "notifications" && (
                      <div>
                        <h2 className="text-lg font-bold mb-6">تنظیمات اعلان‌ها</h2>
                        
                        <div className="space-y-6">
                          <div className="space-y-4">
                            <div className="flex items-center justify-between pb-4 border-b border-gray-200">
                              <div>
                                <p className="font-medium">اعلان‌های قیمت</p>
                                <p className="text-dark-300 text-sm">دریافت اعلان‌های تغییرات قیمت طلا</p>
                              </div>
                              <label className="relative inline-flex items-center cursor-pointer">
                                <input type="checkbox" value="" className="sr-only peer" defaultChecked />
                                <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:translate-x-[-100%] peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                              </label>
                            </div>
                            
                            <div className="flex items-center justify-between pb-4 border-b border-gray-200">
                              <div>
                                <p className="font-medium">اعلان‌های معاملات</p>
                                <p className="text-dark-300 text-sm">دریافت اعلان‌های خرید و فروش</p>
                              </div>
                              <label className="relative inline-flex items-center cursor-pointer">
                                <input type="checkbox" value="" className="sr-only peer" defaultChecked />
                                <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:translate-x-[-100%] peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                              </label>
                            </div>
                            
                            <div className="flex items-center justify-between pb-4 border-b border-gray-200">
                              <div>
                                <p className="font-medium">اعلان‌های امنیتی</p>
                                <p className="text-dark-300 text-sm">دریافت اعلان‌های ورود به حساب و تغییرات امنیتی</p>
                              </div>
                              <label className="relative inline-flex items-center cursor-pointer">
                                <input type="checkbox" value="" className="sr-only peer" defaultChecked />
                                <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:translate-x-[-100%] peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                              </label>
                            </div>
                            
                            <div className="flex items-center justify-between pb-4">
                              <div>
                                <p className="font-medium">اعلان‌های اخبار و بروزرسانی‌ها</p>
                                <p className="text-dark-300 text-sm">دریافت اعلان‌های مربوط به اخبار و بروزرسانی‌های ملی گلد</p>
                              </div>
                              <label className="relative inline-flex items-center cursor-pointer">
                                <input type="checkbox" value="" className="sr-only peer" />
                                <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:translate-x-[-100%] peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                              </label>
                            </div>
                          </div>
                          
                          <div className="pt-4 border-t border-gray-200">
                            <h3 className="font-medium mb-4">روش‌های اطلاع‌رسانی</h3>
                            
                            <div className="space-y-4">
                              <div className="flex items-center justify-between">
                                <p className="font-medium">پیامک</p>
                                <label className="relative inline-flex items-center cursor-pointer">
                                  <input type="checkbox" value="" className="sr-only peer" defaultChecked />
                                  <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:translate-x-[-100%] peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                                </label>
                              </div>
                              
                              <div className="flex items-center justify-between">
                                <p className="font-medium">ایمیل</p>
                                <label className="relative inline-flex items-center cursor-pointer">
                                  <input type="checkbox" value="" className="sr-only peer" />
                                  <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:translate-x-[-100%] peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                                </label>
                              </div>
                              
                              <div className="flex items-center justify-between">
                                <p className="font-medium">اعلان‌های برنامه</p>
                                <label className="relative inline-flex items-center cursor-pointer">
                                  <input type="checkbox" value="" className="sr-only peer" defaultChecked />
                                  <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:translate-x-[-100%] peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                                </label>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
