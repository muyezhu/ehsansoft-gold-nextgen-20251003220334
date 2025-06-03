"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSupabase } from "../../../../hooks/useSupabase";
import Navbar from "../../../../components/Navbar";
import Sidebar from "../../../../components/Sidebar";
import Image from 'next/image'; // Added import
import { User, Shield, Settings, CreditCard, Bell, ArrowLeft, Loader2, Camera, Check, Plus } from "lucide-react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

// Shadcn UI Tabs implementation
const Tabs = {
  Root: ({ value, onValueChange, children }: { value: string, onValueChange: (value: string) => void, children: React.ReactNode }) => {
    return <div>{children}</div>;
  },
  List: ({ children }: { children: React.ReactNode }) => {
    return <div className="flex overflow-x-auto scrollbar-hide border-b border-gray-200">{children}</div>;
  },
  Trigger: ({ value, currentValue, onClick, children }: { value: string, currentValue: string, onClick: () => void, children: React.ReactNode }) => {
    return (
      <button
        className={`flex items-center px-6 py-4 font-medium whitespace-nowrap border-b-2 ${
          currentValue === value 
            ? 'border-primary text-primary'
            : 'border-transparent text-dark-300 hover:text-dark-500'
        }`}
        onClick={onClick}
      >
        {children}
      </button>
    );
  },
  Content: ({ value, currentValue, children }: { value: string, currentValue: string, children: React.ReactNode }) => {
    return currentValue === value ? <div className="p-6">{children}</div> : null;
  }
};

// Zod validation schemas
const personalInfoSchema = z.object({
  full_name: z.string().min(3, "نام و نام خانوادگی باید حداقل 3 کاراکتر باشد"),
  email: z.string().email("ایمیل وارد شده صحیح نیست"),
  national_id: z.string().regex(/^\d{10}$/, "کد ملی باید 10 رقم باشد"),
  address: z.string().min(5, "آدرس باید حداقل 5 کاراکتر باشد"),
  postal_code: z.string().regex(/^\d{10}$/, "کد پستی باید 10 رقم باشد")
});

type PersonalInfoFormData = z.infer<typeof personalInfoSchema>;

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
  
  // React Hook Form with zod validation
  const { 
    register, 
    handleSubmit, 
    formState: { errors }, 
    reset 
  } = useForm<PersonalInfoFormData>({
    resolver: zodResolver(personalInfoSchema),
    defaultValues: {
      full_name: "",
      email: "",
      national_id: "",
      address: "",
      postal_code: ""
    }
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
          const profileData = {
            full_name: data.full_name || "",
            email: data.email || "",
            phone: data.phone || "",
            national_id: data.national_id || "",
            address: data.address || "",
            postal_code: data.postal_code || "",
            avatar_url: data.avatar_url || ""
          };
          
          setProfile(profileData);
          
          // Reset form with new data
          reset({
            full_name: profileData.full_name,
            email: profileData.email,
            national_id: profileData.national_id,
            address: profileData.address,
            postal_code: profileData.postal_code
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
  }, [supabase, router, reset]);
  
  // Handle form submission with validation
  const onSubmit = async (data: PersonalInfoFormData) => {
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
          full_name: data.full_name,
          email: data.email,
          national_id: data.national_id,
          address: data.address,
          postal_code: data.postal_code,
          updated_at: new Date().toISOString()
        })
        .eq('id', session.user.id);
      
      if (error) throw error;
      
      // Update local state with new data
      setProfile(prev => ({ ...prev, ...data }));
      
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
            
            {/* Shadcn Tabs */}
            <div className="bg-white rounded-2xl shadow-sm overflow-hidden mb-6">
              <Tabs.Root value={activeTab} onValueChange={setActiveTab}>
                <Tabs.List>
                  {profileTabs.map((tab) => (
                    <Tabs.Trigger
                      key={tab.id}
                      value={tab.id}
                      currentValue={activeTab}
                      onClick={() => setActiveTab(tab.id)}
                    >
                      {tab.icon}
                      {tab.label}
                    </Tabs.Trigger>
                  ))}
                </Tabs.List>
                
                {/* Tab Content */}
                {isLoading ? (
                  <div className="flex items-center justify-center p-12">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : (
                  <>
                    {error && (
                      <div className="bg-red-50 text-red-600 p-4 rounded-lg m-6">
                        {error}
                      </div>
                    )}
                    
                    {success && (
                      <div className="bg-green-50 text-green-600 p-4 rounded-lg m-6 flex items-center">
                        <Check className="h-5 w-5 ml-2" />
                        {success}
                      </div>
                    )}
                    
                    {/* Personal Information Tab */}
                    <Tabs.Content value="personal" currentValue={activeTab}>
                      <form onSubmit={handleSubmit(onSubmit)}>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {/* Avatar Upload */}
                          <div className="md:col-span-2 flex flex-col items-center mb-6">
                            <div className="relative mb-4">
                              <div className="w-24 h-24 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden">
                                {profile.avatar_url ? (
                                  // TODO: Add domain of profile.avatar_url to next.config.js if it's external
                                  <Image
                                    src={profile.avatar_url} 
                                    alt={profile.full_name || 'User Avatar'}
                                    width={96} // from w-24
                                    height={96} // from h-24
                                    className="object-cover" // Ensure it covers, rounded-full is on parent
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
                              {...register("full_name")}
                              type="text"
                              className={`bg-white w-full border ${errors.full_name ? 'border-red-500' : 'border-gray-300'} rounded-xl h-12 px-4 focus:outline-none text-dark-400`}
                            />
                            {errors.full_name && (
                              <p className="text-red-500 text-sm mt-1">{errors.full_name.message}</p>
                            )}
                          </div>
                          
                          {/* Phone (Read-only) */}
                          <div>
                            <label htmlFor="phone" className="block text-dark-500 mb-2">
                              شماره موبایل
                            </label>
                            <input
                              id="phone"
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
                              {...register("email")}
                              type="email"
                              className={`bg-white w-full border ${errors.email ? 'border-red-500' : 'border-gray-300'} rounded-xl h-12 px-4 focus:outline-none text-dark-400`}
                            />
                            {errors.email && (
                              <p className="text-red-500 text-sm mt-1">{errors.email.message}</p>
                            )}
                          </div>
                          
                          {/* National ID */}
                          <div>
                            <label htmlFor="national_id" className="block text-dark-500 mb-2">
                              کد ملی
                            </label>
                            <input
                              id="national_id"
                              {...register("national_id")}
                              type="text"
                              className={`bg-white w-full border ${errors.national_id ? 'border-red-500' : 'border-gray-300'} rounded-xl h-12 px-4 focus:outline-none text-dark-400`}
                            />
                            {errors.national_id && (
                              <p className="text-red-500 text-sm mt-1">{errors.national_id.message}</p>
                            )}
                          </div>
                          
                          {/* Address */}
                          <div className="md:col-span-2">
                            <label htmlFor="address" className="block text-dark-500 mb-2">
                              آدرس
                            </label>
                            <input
                              id="address"
                              {...register("address")}
                              type="text"
                              className={`bg-white w-full border ${errors.address ? 'border-red-500' : 'border-gray-300'} rounded-xl h-12 px-4 focus:outline-none text-dark-400`}
                            />
                            {errors.address && (
                              <p className="text-red-500 text-sm mt-1">{errors.address.message}</p>
                            )}
                          </div>
                          
                          {/* Postal Code */}
                          <div>
                            <label htmlFor="postal_code" className="block text-dark-500 mb-2">
                              کد پستی
                            </label>
                            <input
                              id="postal_code"
                              {...register("postal_code")}
                              type="text"
                              className={`bg-white w-full border ${errors.postal_code ? 'border-red-500' : 'border-gray-300'} rounded-xl h-12 px-4 focus:outline-none text-dark-400`}
                            />
                            {errors.postal_code && (
                              <p className="text-red-500 text-sm mt-1">{errors.postal_code.message}</p>
                            )}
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
                    </Tabs.Content>
                    
                    {/* Security Tab */}
                    <Tabs.Content value="security" currentValue={activeTab}>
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
                    </Tabs.Content>
                    
                    {/* Preferences Tab */}
                    <Tabs.Content value="preferences" currentValue={activeTab}>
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
                    </Tabs.Content>
                    
                    {/* Payment Methods Tab */}
                    <Tabs.Content value="payment" currentValue={activeTab}>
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
                    </Tabs.Content>
                    
                    {/* Notifications Tab */}
                    <Tabs.Content value="notifications" currentValue={activeTab}>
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
                              <p className="text-dark-300 text-sm">دریافت اعلان‌های مربوط به امنیت حساب</p>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                              <input type="checkbox" value="" className="sr-only peer" defaultChecked />
                              <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:translate-x-[-100%] peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                            </label>
                          </div>
                        </div>
                      </div>
                    </Tabs.Content>
                  </>
                )}
              </Tabs.Root>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
