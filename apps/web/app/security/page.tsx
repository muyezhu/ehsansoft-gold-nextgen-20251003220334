"use client";

import { useState } from "react";
import { Navbar } from "../../components/Navbar";
import { Sidebar } from "../../components/Sidebar";
import { Shield, Key, Smartphone, Eye, EyeOff, Check, AlertCircle, Loader2 } from "lucide-react";

export default function SecurityPage() {
  const [activeTab, setActiveTab] = useState<"password" | "2fa" | "devices">("password");
  
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  const [isPasswordChanging, setIsPasswordChanging] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<{type: "success" | "error", text: string} | null>(null);
  
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [isToggling2FA, setIsToggling2FA] = useState(false);
  const [twoFactorMessage, setTwoFactorMessage] = useState<{type: "success" | "error", text: string} | null>(null);
  
  const [phoneNumber, setPhoneNumber] = useState("091*****789");
  const [otpCode, setOtpCode] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  
  const [devices, setDevices] = useState([
    { id: 1, name: "Chrome - Windows", lastActive: "هم اکنون", isCurrent: true },
    { id: 2, name: "Safari - iPhone", lastActive: "3 روز پیش", isCurrent: false },
    { id: 3, name: "Firefox - Mac", lastActive: "1 هفته پیش", isCurrent: false },
  ]);
  
  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (newPassword !== confirmPassword) {
      setPasswordMessage({
        type: "error",
        text: "رمز عبور جدید و تکرار آن مطابقت ندارند."
      });
      return;
    }
    
    setIsPasswordChanging(true);
    setPasswordMessage(null);
    
    // Simulate API call
    setTimeout(() => {
      setIsPasswordChanging(false);
      setPasswordMessage({
        type: "success",
        text: "رمز عبور شما با موفقیت تغییر یافت."
      });
      
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      
      // Clear success message after 3 seconds
      setTimeout(() => setPasswordMessage(null), 3000);
    }, 1000);
  };
  
  const handleToggle2FA = () => {
    setIsToggling2FA(true);
    setTwoFactorMessage(null);
    
    // Simulate API call
    setTimeout(() => {
      setTwoFactorEnabled(!twoFactorEnabled);
      setIsToggling2FA(false);
      setTwoFactorMessage({
        type: "success",
        text: twoFactorEnabled 
          ? "احراز هویت دو مرحله‌ای غیرفعال شد." 
          : "احراز هویت دو مرحله‌ای فعال شد. از این پس برای ورود به حساب کاربری خود، کد تایید نیز دریافت خواهید کرد."
      });
      
      // Clear success message after 3 seconds
      setTimeout(() => setTwoFactorMessage(null), 3000);
    }, 1000);
  };
  
  const handleVerifyOTP = (e: React.FormEvent) => {
    e.preventDefault();
    setIsVerifying(true);
    
    // Simulate API call
    setTimeout(() => {
      setIsVerifying(false);
      if (otpCode === "123456") {
        handleToggle2FA();
        setOtpCode("");
      } else {
        setTwoFactorMessage({
          type: "error",
          text: "کد وارد شده صحیح نیست."
        });
      }
    }, 1000);
  };
  
  const handleLogoutDevice = (deviceId: number) => {
    // Simulate API call
    setDevices(devices.filter(device => device.id !== deviceId));
  };
  
  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-4xl mx-auto">
            <h1 className="text-3xl font-bold text-dark-500 mb-6">تنظیمات امنیتی</h1>
            
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              {/* Tabs */}
              <div className="flex border-b border-gray-200">
                <button
                  onClick={() => setActiveTab("password")}
                  className={`px-6 py-4 text-sm font-medium flex items-center ${
                    activeTab === "password" 
                      ? "border-b-2 border-primary text-primary" 
                      : "text-gray-500 hover:text-gray-700"
                  }`}
                >
                  <Key className="ml-2 w-4 h-4" />
                  تغییر رمز عبور
                </button>
                
                <button
                  onClick={() => setActiveTab("2fa")}
                  className={`px-6 py-4 text-sm font-medium flex items-center ${
                    activeTab === "2fa" 
                      ? "border-b-2 border-primary text-primary" 
                      : "text-gray-500 hover:text-gray-700"
                  }`}
                >
                  <Shield className="ml-2 w-4 h-4" />
                  احراز هویت دو مرحله‌ای
                </button>
                
                <button
                  onClick={() => setActiveTab("devices")}
                  className={`px-6 py-4 text-sm font-medium flex items-center ${
                    activeTab === "devices" 
                      ? "border-b-2 border-primary text-primary" 
                      : "text-gray-500 hover:text-gray-700"
                  }`}
                >
                  <Smartphone className="ml-2 w-4 h-4" />
                  دستگاه‌های فعال
                </button>
              </div>
              
              {/* Password Change Tab */}
              {activeTab === "password" && (
                <div className="p-6">
                  {passwordMessage && (
                    <div className={`p-4 rounded-lg mb-6 flex items-center ${
                      passwordMessage.type === "success" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                    }`}>
                      {passwordMessage.type === "success" ? (
                        <Check className="w-5 h-5 ml-2 flex-shrink-0" />
                      ) : (
                        <AlertCircle className="w-5 h-5 ml-2 flex-shrink-0" />
                      )}
                      <span>{passwordMessage.text}</span>
                    </div>
                  )}
                  
                  <form onSubmit={handlePasswordChange}>
                    <div className="space-y-4 max-w-md">
                      <div>
                        <label htmlFor="currentPassword" className="block text-sm font-medium text-gray-700 mb-1">
                          رمز عبور فعلی
                        </label>
                        <div className="relative">
                          <input
                            type={showCurrentPassword ? "text" : "password"}
                            id="currentPassword"
                            required
                            value={currentPassword}
                            onChange={(e) => setCurrentPassword(e.target.value)}
                            className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                          />
                          <button
                            type="button"
                            onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                            className="absolute inset-y-0 left-0 px-3 flex items-center text-gray-500 hover:text-gray-700"
                          >
                            {showCurrentPassword ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>
                      
                      <div>
                        <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700 mb-1">
                          رمز عبور جدید
                        </label>
                        <div className="relative">
                          <input
                            type={showNewPassword ? "text" : "password"}
                            id="newPassword"
                            required
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                          />
                          <button
                            type="button"
                            onClick={() => setShowNewPassword(!showNewPassword)}
                            className="absolute inset-y-0 left-0 px-3 flex items-center text-gray-500 hover:text-gray-700"
                          >
                            {showNewPassword ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                        <p className="mt-1 text-xs text-gray-500">
                          رمز عبور باید حداقل 8 کاراکتر و شامل حروف بزرگ، کوچک و اعداد باشد.
                        </p>
                      </div>
                      
                      <div>
                        <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1">
                          تکرار رمز عبور جدید
                        </label>
                        <div className="relative">
                          <input
                            type={showConfirmPassword ? "text" : "password"}
                            id="confirmPassword"
                            required
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            className="absolute inset-y-0 left-0 px-3 flex items-center text-gray-500 hover:text-gray-700"
                          >
                            {showConfirmPassword ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>
                      
                      <div className="pt-4">
                        <button
                          type="submit"
                          disabled={isPasswordChanging}
                          className="bg-primary text-white rounded-lg px-6 py-3 font-medium flex items-center disabled:bg-gray-400"
                        >
                          {isPasswordChanging ? (
                            <>
                              <Loader2 className="ml-2 w-5 h-5 animate-spin" />
                              در حال اعمال تغییرات...
                            </>
                          ) : (
                            "تغییر رمز عبور"
                          )}
                        </button>
                      </div>
                    </div>
                  </form>
                </div>
              )}
              
              {/* 2FA Tab */}
              {activeTab === "2fa" && (
                <div className="p-6">
                  {twoFactorMessage && (
                    <div className={`p-4 rounded-lg mb-6 flex items-center ${
                      twoFactorMessage.type === "success" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                    }`}>
                      {twoFactorMessage.type === "success" ? (
                        <Check className="w-5 h-5 ml-2 flex-shrink-0" />
                      ) : (
                        <AlertCircle className="w-5 h-5 ml-2 flex-shrink-0" />
                      )}
                      <span>{twoFactorMessage.text}</span>
                    </div>
                  )}
                  
                  <div className="max-w-lg">
                    <div className="bg-gray-50 p-4 rounded-lg mb-6">
                      <div className="flex items-start">
                        <Shield className="w-10 h-10 text-primary ml-4 flex-shrink-0" />
                        <div>
                          <h3 className="font-medium text-lg mb-1">احراز هویت دو مرحله‌ای</h3>
                          <p className="text-gray-600 text-sm">
                            با فعال کردن این قابلیت، علاوه بر رمز عبور، برای ورود به حساب کاربری خود نیاز به وارد کردن کد تاییدی دارید که به شماره موبایل شما ارسال می‌شود. این لایه امنیتی اضافی از حساب شما در برابر سرقت محافظت می‌کند.
                          </p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                      <div>
                        <h4 className="font-medium">وضعیت احراز هویت دو مرحله‌ای</h4>
                        <p className="text-sm text-gray-500 mt-1">
                          {twoFactorEnabled ? "فعال" : "غیرفعال"}
                        </p>
                      </div>
                      
                      {!twoFactorEnabled && !isVerifying ? (
                        <button
                          onClick={handleToggle2FA}
                          disabled={isToggling2FA}
                          className="bg-primary text-white rounded-lg px-4 py-2 text-sm font-medium flex items-center"
                        >
                          {isToggling2FA ? (
                            <>
                              <Loader2 className="ml-2 w-4 h-4 animate-spin" />
                              در حال فعال‌سازی...
                            </>
                          ) : (
                            "فعال‌سازی"
                          )}
                        </button>
                      ) : twoFactorEnabled && !isVerifying ? (
                        <button
                          onClick={handleToggle2FA}
                          disabled={isToggling2FA}
                          className="border border-red-500 text-red-500 hover:bg-red-50 rounded-lg px-4 py-2 text-sm font-medium flex items-center"
                        >
                          {isToggling2FA ? (
                            <>
                              <Loader2 className="ml-2 w-4 h-4 animate-spin" />
                              در حال غیرفعال‌سازی...
                            </>
                          ) : (
                            "غیرفعال‌سازی"
                          )}
                        </button>
                      ) : null}
                    </div>
                    
                    {isVerifying && (
                      <div className="mt-6 p-4 border border-gray-200 rounded-lg">
                        <h4 className="font-medium mb-3">تایید شماره موبایل</h4>
                        <p className="text-sm text-gray-600 mb-4">
                          یک کد تایید به شماره {phoneNumber} ارسال شد. لطفا کد را وارد کنید.
                        </p>
                        
                        <form onSubmit={handleVerifyOTP} className="space-y-4">
                          <div>
                            <label htmlFor="otpCode" className="block text-sm font-medium text-gray-700 mb-1">
                              کد تایید
                            </label>
                            <input
                              type="text"
                              id="otpCode"
                              required
                              value={otpCode}
                              onChange={(e) => setOtpCode(e.target.value)}
                              className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                              placeholder="123456"
                              maxLength={6}
                            />
                          </div>
                          
                          <div className="flex space-x-3 space-x-reverse">
                            <button
                              type="submit"
                              disabled={isToggling2FA}
                              className="bg-primary text-white rounded-lg px-4 py-2 text-sm font-medium flex items-center"
                            >
                              {isToggling2FA ? (
                                <>
                                  <Loader2 className="ml-2 w-4 h-4 animate-spin" />
                                  در حال تایید...
                                </>
                              ) : (
                                "تایید کد"
                              )}
                            </button>
                            
                            <button
                              type="button"
                              onClick={() => setIsVerifying(false)}
                              className="border border-gray-300 text-gray-700 hover:bg-gray-50 rounded-lg px-4 py-2 text-sm font-medium"
                            >
                              انصراف
                            </button>
                          </div>
                        </form>
                      </div>
                    )}
                  </div>
                </div>
              )}
              
              {/* Active Devices Tab */}
              {activeTab === "devices" && (
                <div className="p-6">
                  <div className="bg-gray-50 p-4 rounded-lg mb-6">
                    <div className="flex items-start">
                      <Smartphone className="w-10 h-10 text-primary ml-4 flex-shrink-0" />
                      <div>
                        <h3 className="font-medium text-lg mb-1">دستگاه‌های فعال</h3>
                        <p className="text-gray-600 text-sm">
                          در این بخش می‌توانید دستگاه‌هایی را که در حال حاضر به حساب کاربری شما متصل هستند مشاهده و مدیریت کنید. در صورت مشاهده دستگاه مشکوک، میتوانید آن را از لیست خارج کنید.
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="divide-y divide-gray-100">
                    {devices.map((device) => (
                      <div key={device.id} className="py-4 flex items-center justify-between">
                        <div>
                          <div className="flex items-center">
                            <Smartphone className="w-5 h-5 text-gray-500 ml-2" />
                            <h4 className="font-medium">
                              {device.name}
                              {device.isCurrent && (
                                <span className="mr-2 px-2 py-0.5 bg-green-100 text-green-800 text-xs rounded-full">
                                  دستگاه فعلی
                                </span>
                              )}
                            </h4>
                          </div>
                          <p className="text-sm text-gray-500 mt-1">
                            آخرین فعالیت: {device.lastActive}
                          </p>
                        </div>
                        
                        {!device.isCurrent && (
                          <button
                            onClick={() => handleLogoutDevice(device.id)}
                            className="text-red-500 hover:text-red-700 text-sm"
                          >
                            خروج از سیستم
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 