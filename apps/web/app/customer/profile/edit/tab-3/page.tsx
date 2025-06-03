"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSupabase } from "../../../../../../hooks/useSupabase";
import Image from 'next/image'; // Added import
import { ArrowLeft, Loader2, Shield, Lock, Smartphone, LogOut, Check, AlertCircle } from "lucide-react";
import Link from "next/link";
import Navbar from "../../../../../../components/Navbar";
import Sidebar from "../../../../../../components/Sidebar";

// Device session type
type DeviceSession = {
  id: string;
  device_name: string;
  browser: string;
  os: string;
  ip_address: string;
  last_active: string;
  is_current: boolean;
};

export default function ProfileSecurityTab() {
  const router = useRouter();
  const { supabase } = useSupabase();
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  // Two-factor authentication state
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [showTwoFactorSetup, setShowTwoFactorSetup] = useState(false);
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [twoFactorQRCode, setTwoFactorQRCode] = useState("");
  const [twoFactorSecret, setTwoFactorSecret] = useState("");
  
  // Password change
  const [passwordForm, setPasswordForm] = useState({
    current_password: "",
    new_password: "",
    confirm_password: ""
  });
  
  // Connected devices
  const [devices, setDevices] = useState<DeviceSession[]>([]);
  
  // Load user security data
  useEffect(() => {
    async function loadSecurityData() {
      try {
        setIsLoading(true);
        
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session) {
          router.push('/account/login');
          return;
        }
        
        // For development purposes, using mock data
        // In production, fetch the actual 2FA status from the user's profile
        setTwoFactorEnabled(false);
        
        // Mock devices data
        const mockDevices: DeviceSession[] = [
          {
            id: "current-session",
            device_name: "My Computer",
            browser: "Chrome 118",
            os: "Windows 11",
            ip_address: "192.168.1.xxx",
            last_active: new Date().toISOString(),
            is_current: true
          },
          {
            id: "session-1",
            device_name: "iPhone 13",
            browser: "Safari Mobile",
            os: "iOS 17",
            ip_address: "172.16.254.xxx",
            last_active: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
            is_current: false
          },
          {
            id: "session-2",
            device_name: "Work Laptop",
            browser: "Edge 118",
            os: "Windows 10",
            ip_address: "10.0.0.xxx",
            last_active: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
            is_current: false
          }
        ];
        
        setDevices(mockDevices);
      } catch (err) {
        console.error('Error loading security data:', err);
        setError('خطا در بارگذاری اطلاعات امنیتی');
      } finally {
        setIsLoading(false);
      }
    }
    
    loadSecurityData();
  }, [supabase, router]);
  
  // Handle password form input change
  const handlePasswordInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setPasswordForm(prev => ({ ...prev, [name]: value }));
  };
  
  // Handle password change form submit
  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    setError(null);
    setSuccess(null);
    
    try {
      // Validate password
      if (passwordForm.new_password !== passwordForm.confirm_password) {
        throw new Error('رمز عبور جدید و تکرار آن مطابقت ندارند');
      }
      
      if (passwordForm.new_password.length < 8) {
        throw new Error('رمز عبور جدید باید حداقل 8 کاراکتر باشد');
      }
      
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // In production, use the actual Supabase auth to update the password:
      // const { error } = await supabase.auth.updateUser({
      //   password: passwordForm.new_password
      // });
      
      setSuccess('رمز عبور با موفقیت بروزرسانی شد');
      
      // Reset form
      setPasswordForm({
        current_password: "",
        new_password: "",
        confirm_password: ""
      });
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setSuccess(null);
      }, 3000);
    } catch (err: any) {
      console.error('Error changing password:', err);
      setError(err.message || 'خطا در تغییر رمز عبور');
    } finally {
      setIsProcessing(false);
    }
  };
  
  // Handle two-factor activation
  const handleToggleTwoFactor = async () => {
    if (twoFactorEnabled) {
      // Disable 2FA flow
      setIsProcessing(true);
      
      try {
        // Simulate API call delay
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        setTwoFactorEnabled(false);
        setSuccess('احراز هویت دو مرحله‌ای غیرفعال شد');
        
        // Clear success message after 3 seconds
        setTimeout(() => {
          setSuccess(null);
        }, 3000);
      } catch (err) {
        console.error('Error disabling 2FA:', err);
        setError('خطا در غیرفعال‌سازی احراز هویت دو مرحله‌ای');
      } finally {
        setIsProcessing(false);
      }
    } else {
      // Show setup form
      setTwoFactorSecret("ABCDEFGHIJKLMNOP"); // This would be generated on the server
      setTwoFactorQRCode("https://api.qrserver.com/v1/create-qr-code/?data=otpauth://totp/MelliGold:user@example.com?secret=ABCDEFGHIJKLMNOP&issuer=MelliGold&algorithm=SHA1&digits=6&period=30");
      setShowTwoFactorSetup(true);
    }
  };
  
  // Handle two-factor confirmation
  const handleConfirmTwoFactor = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    setError(null);
    
    try {
      // Validate entered code
      if (twoFactorCode.length !== 6 || !/^\d+$/.test(twoFactorCode)) {
        throw new Error('کد وارد شده باید 6 رقم باشد');
      }
      
      // In production, validate the code against the secret:
      // const isValid = validateOTP(twoFactorSecret, twoFactorCode);
      // if (!isValid) throw new Error('کد وارد شده صحیح نیست');
      
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setTwoFactorEnabled(true);
      setShowTwoFactorSetup(false);
      setTwoFactorCode("");
      setSuccess('احراز هویت دو مرحله‌ای با موفقیت فعال شد');
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setSuccess(null);
      }, 3000);
    } catch (err: any) {
      console.error('Error confirming 2FA:', err);
      setError(err.message || 'خطا در فعال‌سازی احراز هویت دو مرحله‌ای');
    } finally {
      setIsProcessing(false);
    }
  };
  
  // Handle logout device
  const handleLogoutDevice = async (deviceId: string) => {
    setIsProcessing(true);
    setError(null);
    
    try {
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Update local state
      setDevices(devices.filter(device => device.id !== deviceId));
      
      setSuccess('دستگاه با موفقیت خارج شد');
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setSuccess(null);
      }, 3000);
    } catch (err) {
      console.error('Error logging out device:', err);
      setError('خطا در خروج از دستگاه');
    } finally {
      setIsProcessing(false);
    }
  };
  
  // Handle logout all devices
  const handleLogoutAllDevices = async () => {
    if (!window.confirm('آیا از خروج از تمام دستگاه‌ها اطمینان دارید؟ شما نیز از سیستم فعلی خارج خواهید شد.')) {
      return;
    }
    
    setIsProcessing(true);
    setError(null);
    
    try {
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // In production, call the Supabase auth method to sign out of all sessions
      // const { error } = await supabase.auth.signOut({ scope: 'global' });
      
      // Redirect to login page
      router.push('/account/login');
    } catch (err) {
      console.error('Error logging out all devices:', err);
      setError('خطا در خروج از تمام دستگاه‌ها');
      setIsProcessing(false);
    }
  };
  
  // Format date to a readable string
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-5xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-bold text-dark-500">تنظیمات امنیتی</h1>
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
                
                {/* Password Change Section */}
                <div className="bg-white rounded-2xl shadow-sm p-6">
                  <div className="flex items-center mb-4">
                    <Lock className="text-primary w-6 h-6 ml-2" />
                    <h2 className="text-lg font-bold text-dark-500">تغییر رمز عبور</h2>
                  </div>
                  
                  <p className="text-dark-300 mb-6">
                    برای امنیت بیشتر، توصیه می‌شود رمز عبور خود را به صورت دوره‌ای تغییر دهید و از رمزهای قوی استفاده کنید.
                  </p>
                  
                  <form onSubmit={handlePasswordChange} className="space-y-4">
                    <div>
                      <label htmlFor="current_password" className="block text-dark-500 mb-2">
                        رمز عبور فعلی
                      </label>
                      <input
                        id="current_password"
                        name="current_password"
                        type="password"
                        value={passwordForm.current_password}
                        onChange={handlePasswordInputChange}
                        className="bg-white w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none"
                        required
                      />
                    </div>
                    
                    <div>
                      <label htmlFor="new_password" className="block text-dark-500 mb-2">
                        رمز عبور جدید
                      </label>
                      <input
                        id="new_password"
                        name="new_password"
                        type="password"
                        value={passwordForm.new_password}
                        onChange={handlePasswordInputChange}
                        className="bg-white w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none"
                        required
                        minLength={8}
                      />
                      <p className="text-xs text-dark-300 mt-1">
                        رمز عبور باید حداقل 8 کاراکتر و شامل حروف و اعداد باشد
                      </p>
                    </div>
                    
                    <div>
                      <label htmlFor="confirm_password" className="block text-dark-500 mb-2">
                        تکرار رمز عبور جدید
                      </label>
                      <input
                        id="confirm_password"
                        name="confirm_password"
                        type="password"
                        value={passwordForm.confirm_password}
                        onChange={handlePasswordInputChange}
                        className="bg-white w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none"
                        required
                      />
                    </div>
                    
                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={isProcessing}
                        className="bg-primary text-white rounded-xl py-3 px-6 flex items-center"
                      >
                        {isProcessing ? (
                          <>
                            <Loader2 className="h-5 w-5 ml-2 animate-spin" />
                            در حال پردازش...
                          </>
                        ) : (
                          "تغییر رمز عبور"
                        )}
                      </button>
                    </div>
                  </form>
                </div>
                
                {/* Two-Factor Authentication Section */}
                <div className="bg-white rounded-2xl shadow-sm p-6">
                  <div className="flex items-center mb-4">
                    <Shield className="text-primary w-6 h-6 ml-2" />
                    <h2 className="text-lg font-bold text-dark-500">احراز هویت دو مرحله‌ای</h2>
                  </div>
                  
                  <p className="text-dark-300 mb-6">
                    با فعال‌سازی احراز هویت دو مرحله‌ای، هنگام ورود به حساب کاربری علاوه بر رمز عبور، یک کد یکبار مصرف نیز از شما درخواست می‌شود.
                  </p>
                  
                  {showTwoFactorSetup ? (
                    <div className="border border-gray-200 rounded-xl p-6">
                      <h3 className="font-bold text-dark-500 mb-4">راه‌اندازی احراز هویت دو مرحله‌ای</h3>
                      
                      <div className="space-y-4">
                        <p className="text-dark-400">
                          برای فعال‌سازی احراز هویت دو مرحله‌ای، مراحل زیر را دنبال کنید:
                        </p>
                        
                        <ol className="list-decimal list-inside space-y-2 text-dark-400">
                          <li>برنامه Google Authenticator یا Microsoft Authenticator را روی گوشی خود نصب کنید.</li>
                          <li>کد QR زیر را با برنامه اسکن کنید یا کد را به صورت دستی وارد نمایید.</li>
                          <li>کد 6 رقمی نمایش داده شده در برنامه را در کادر زیر وارد کنید.</li>
                        </ol>
                        
                        <div className="flex flex-col items-center my-6">
                          <div className="bg-white border border-gray-200 rounded-xl p-4 mb-4">
                            {/* TODO: If twoFactorQRCode can be an external URL, add domain to next.config.js */}
                            <Image
                              src={twoFactorQRCode} 
                              alt="QR Code for 2FA" 
                              width={192} // from w-48 (48*4=192)
                              height={192} // from h-48
                              className="w-48 h-48" // Kept for any additional styling
                            />
                          </div>
                          
                          <div className="text-center">
                            <p className="text-dark-300 text-sm mb-2">کد را می‌توانید به صورت دستی نیز وارد کنید:</p>
                            <div className="font-mono bg-gray-100 px-4 py-2 rounded-lg text-dark-500 select-all">
                              {twoFactorSecret}
                            </div>
                          </div>
                        </div>
                        
                        <form onSubmit={handleConfirmTwoFactor} className="pt-4">
                          <div className="mb-4">
                            <label htmlFor="totp_code" className="block text-dark-500 mb-2">
                              کد تایید
                            </label>
                            <input
                              id="totp_code"
                              type="text"
                              value={twoFactorCode}
                              onChange={(e) => setTwoFactorCode(e.target.value)}
                              placeholder="کد 6 رقمی را وارد کنید"
                              className="bg-white w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none"
                              maxLength={6}
                              inputMode="numeric"
                              pattern="[0-9]*"
                              required
                            />
                          </div>
                          
                          <div className="flex space-x-4 space-x-reverse">
                            <button
                              type="submit"
                              disabled={isProcessing}
                              className="bg-primary text-white rounded-xl py-3 px-6 flex items-center"
                            >
                              {isProcessing ? (
                                <>
                                  <Loader2 className="h-5 w-5 ml-2 animate-spin" />
                                  در حال پردازش...
                                </>
                              ) : (
                                "فعال‌سازی"
                              )}
                            </button>
                            
                            <button
                              type="button"
                              onClick={() => setShowTwoFactorSetup(false)}
                              className="border border-gray-300 text-dark-400 rounded-xl py-3 px-6"
                              disabled={isProcessing}
                            >
                              انصراف
                            </button>
                          </div>
                        </form>
                      </div>
                    </div>
                  ) : (
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="font-medium">
                          {twoFactorEnabled ? (
                            <span className="text-green-600 flex items-center">
                              <Check className="h-5 w-5 ml-1" />
                              احراز هویت دو مرحله‌ای فعال است
                            </span>
                          ) : (
                            <span className="text-dark-400">
                              احراز هویت دو مرحله‌ای غیرفعال است
                            </span>
                          )}
                        </p>
                        <p className="text-dark-300 text-sm mt-1">
                          {twoFactorEnabled ? 
                            "حساب کاربری شما با یک لایه امنیتی اضافی محافظت می‌شود" :
                            "برای امنیت بیشتر، فعال‌سازی احراز هویت دو مرحله‌ای توصیه می‌شود"
                          }
                        </p>
                      </div>
                      
                      <button
                        onClick={handleToggleTwoFactor}
                        disabled={isProcessing}
                        className={`rounded-xl py-2 px-4 ${
                          twoFactorEnabled
                            ? "bg-white border border-gray-300 text-dark-400 hover:bg-gray-50"
                            : "bg-primary text-white"
                        }`}
                      >
                        {isProcessing ? (
                          <Loader2 className="h-5 w-5 animate-spin" />
                        ) : twoFactorEnabled ? (
                          "غیرفعال‌سازی"
                        ) : (
                          "فعال‌سازی"
                        )}
                      </button>
                    </div>
                  )}
                </div>
                
                {/* Connected Devices Section */}
                <div className="bg-white rounded-2xl shadow-sm p-6">
                  <div className="flex items-center mb-4">
                    <Smartphone className="text-primary w-6 h-6 ml-2" />
                    <h2 className="text-lg font-bold text-dark-500">دستگاه‌های متصل</h2>
                  </div>
                  
                  <p className="text-dark-300 mb-6">
                    لیست دستگاه‌هایی که در حال حاضر به حساب کاربری شما متصل هستند. می‌توانید دستگاه‌های غیرفعال را خارج کنید.
                  </p>
                  
                  <div className="space-y-4">
                    {devices.map((device) => (
                      <div key={device.id} className={`border ${device.is_current ? 'border-primary' : 'border-gray-200'} rounded-xl p-4`}>
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="font-medium text-dark-500 flex items-center">
                              {device.device_name}
                              {device.is_current && (
                                <span className="mr-2 bg-primary/10 text-primary text-xs px-2 py-0.5 rounded-full">
                                  دستگاه فعلی
                                </span>
                              )}
                            </div>
                            <div className="text-dark-300 text-sm mt-1">
                              {device.browser} | {device.os}
                            </div>
                            <div className="text-dark-300 text-sm mt-1">
                              آدرس IP: {device.ip_address}
                            </div>
                            <div className="text-dark-300 text-sm mt-1">
                              آخرین فعالیت: {formatDate(device.last_active)}
                            </div>
                          </div>
                          
                          {!device.is_current && (
                            <button
                              onClick={() => handleLogoutDevice(device.id)}
                              className="text-red-500 hover:text-red-700 flex items-center text-sm"
                              disabled={isProcessing}
                            >
                              {isProcessing ? (
                                <Loader2 className="h-4 w-4 ml-1 animate-spin" />
                              ) : (
                                <>
                                  <LogOut className="h-4 w-4 ml-1" />
                                  خروج
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <div className="mt-6 pt-6 border-t border-gray-200">
                    <button
                      onClick={handleLogoutAllDevices}
                      className="bg-red-50 text-red-600 border border-red-200 rounded-xl py-2 px-4 hover:bg-red-100"
                      disabled={isProcessing}
                    >
                      {isProcessing ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                      ) : (
                        "خروج از تمام دستگاه‌ها"
                      )}
                    </button>
                  </div>
                </div>
                
                {/* Login History Section */}
                <div className="bg-white rounded-2xl shadow-sm p-6">
                  <h2 className="text-lg font-bold text-dark-500 mb-4">تاریخچه ورود</h2>
                  
                  <p className="text-dark-300 mb-4">
                    آخرین ورودهای موفق و ناموفق به حساب کاربری شما نمایش داده می‌شود. در صورت مشاهده فعالیت مشکوک، رمز عبور خود را تغییر دهید.
                  </p>
                  
                  <div className="py-8 text-center">
                    <p className="text-dark-300">این قابلیت به زودی در دسترس قرار خواهد گرفت</p>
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
