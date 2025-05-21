"use client";

import { useState, useEffect } from "react";
import { Navbar } from "../../components/Navbar";
import { Sidebar } from "../../components/Sidebar";
import { useSupabase } from "../../hooks/useSupabase";
import { Shield, Eye, EyeOff, Smartphone, Lock, AlertTriangle, CheckCircle, Loader2 } from "lucide-react";

export default function SecurityPage() {
  const { user, supabase } = useSupabase();
  const [isMFAEnabled, setIsMFAEnabled] = useState(false);
  const [showPasswordSection, setShowPasswordSection] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    // Check if MFA is enabled for the user via a local storage setting
    // In a real app, this would come from a proper user settings table
    if (user) {
      const storedMFA = localStorage.getItem(`mfa_enabled_${user.id}`);
      setIsMFAEnabled(storedMFA === 'true');
    }
  }, [user]);

  const toggleMFA = async () => {
    if (!user) return;
    
    setLoading(true);
    setError(null);
    setSuccess(null);
    
    try {
      // In a real implementation, this would update a database record
      // For now, we'll use localStorage as a simulation
      localStorage.setItem(`mfa_enabled_${user.id}`, (!isMFAEnabled).toString());
      setIsMFAEnabled(!isMFAEnabled);
      setSuccess(isMFAEnabled ? 
        'احراز هویت دو مرحله‌ای با موفقیت غیرفعال شد' : 
        'احراز هویت دو مرحله‌ای با موفقیت فعال شد'
      );
    } catch (err: any) {
      console.error('Error toggling MFA:', err);
      setError(err.message || 'خطا در تغییر وضعیت احراز هویت دو مرحله‌ای');
    } finally {
      setLoading(false);
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (newPassword !== confirmPassword) {
      setError('رمزهای عبور جدید مطابقت ندارند');
      return;
    }
    
    setLoading(true);
    setError(null);
    setSuccess(null);
    
    try {
      // Update password through Supabase Auth
      const { error } = await supabase.auth.updateUser({
        password: newPassword
      });
      
      if (error) throw error;
      
      setSuccess('رمز عبور با موفقیت تغییر یافت');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      console.error('Error changing password:', err);
      setError(err.message || 'خطا در تغییر رمز عبور');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-6xl mx-auto">
            <h1 className="text-3xl font-bold text-dark-500 mb-6">تنظیمات امنیتی</h1>
            
            {error && (
              <div className="mb-6 bg-red-100 border border-red-300 rounded-xl p-4 flex items-center">
                <AlertTriangle className="text-red-500 w-6 h-6 ml-3" />
                <p className="text-red-600">{error}</p>
              </div>
            )}
            
            {success && (
              <div className="mb-6 bg-green-100 border border-green-300 rounded-xl p-4 flex items-center">
                <CheckCircle className="text-green-500 w-6 h-6 ml-3" />
                <p className="text-green-600">{success}</p>
              </div>
            )}
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Two-factor Authentication */}
              <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
                <div className="flex items-center mb-4">
                  <Smartphone className="text-primary w-6 h-6 ml-3" />
                  <h2 className="text-xl font-bold text-dark-500">احراز هویت دو مرحله‌ای</h2>
                </div>
                
                <p className="text-dark-400 mb-6">
                  با فعال‌سازی احراز هویت دو مرحله‌ای، برای ورود به حساب کاربری خود، علاوه بر رمز عبور، به یک کد یکبار مصرف نیز نیاز خواهید داشت.
                </p>
                
                <div className="flex items-center justify-between">
                  <span className="text-dark-500">
                    وضعیت: <span className={`font-bold ${isMFAEnabled ? 'text-success' : 'text-danger'}`}>
                      {isMFAEnabled ? 'فعال' : 'غیرفعال'}
                    </span>
                  </span>
                  
                  <button
                    onClick={toggleMFA}
                    disabled={loading}
                    className={`px-4 py-2 rounded-xl ${
                      isMFAEnabled 
                      ? 'bg-danger text-white' 
                      : 'bg-success text-white'
                    } flex items-center justify-center`}
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-5 h-5 ml-2 animate-spin" />
                        در حال پردازش...
                      </>
                    ) : (
                      isMFAEnabled ? 'غیرفعال‌سازی' : 'فعال‌سازی'
                    )}
                  </button>
                </div>
              </div>
              
              {/* Change Password */}
              <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
                <div className="flex items-center mb-4">
                  <Lock className="text-primary w-6 h-6 ml-3" />
                  <h2 className="text-xl font-bold text-dark-500">تغییر رمز عبور</h2>
                </div>
                
                <p className="text-dark-400 mb-6">
                  برای افزایش امنیت حساب کاربری خود، توصیه می‌شود رمز عبور خود را به صورت دوره‌ای تغییر دهید.
                </p>
                
                <button
                  onClick={() => setShowPasswordSection(!showPasswordSection)}
                  className="px-4 py-2 bg-primary text-white rounded-xl w-full mb-4"
                >
                  {showPasswordSection ? 'بستن فرم تغییر رمز' : 'تغییر رمز عبور'}
                </button>
                
                {showPasswordSection && (
                  <form onSubmit={changePassword} className="space-y-4">
                    <div>
                      <label htmlFor="newPassword" className="block text-dark-500 mb-2">رمز عبور جدید</label>
                      <input
                        type={passwordVisible ? "text" : "password"}
                        id="newPassword"
                        className="bg-white w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                        minLength={8}
                      />
                    </div>
                    
                    <div>
                      <label htmlFor="confirmPassword" className="block text-dark-500 mb-2">تکرار رمز عبور جدید</label>
                      <div className="relative">
                        <input
                          type={passwordVisible ? "text" : "password"}
                          id="confirmPassword"
                          className="bg-white w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          required
                          minLength={8}
                        />
                        <button
                          type="button"
                          onClick={() => setPasswordVisible(!passwordVisible)}
                          className="absolute left-3 top-3 text-gray-500"
                        >
                          {passwordVisible ? <EyeOff size={20} /> : <Eye size={20} />}
                        </button>
                      </div>
                    </div>
                    
                    <button
                      type="submit"
                      disabled={loading}
                      className="bg-primary text-white rounded-xl py-3 px-6 w-full flex items-center justify-center"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-5 h-5 ml-2 animate-spin" />
                          در حال پردازش...
                        </>
                      ) : (
                        'تغییر رمز عبور'
                      )}
                    </button>
                  </form>
                )}
              </div>
              
              {/* Security Activity Log */}
              <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm lg:col-span-2">
                <div className="flex items-center mb-4">
                  <Shield className="text-primary w-6 h-6 ml-3" />
                  <h2 className="text-xl font-bold text-dark-500">گزارش فعالیت‌های امنیتی</h2>
                </div>
                
                <p className="text-dark-400 mb-6">
                  آخرین فعالیت‌های امنیتی حساب کاربری شما در این بخش نمایش داده می‌شود.
                </p>
                
                <div className="border border-gray-200 rounded-xl divide-y">
                  <div className="p-4 flex justify-between items-center">
                    <div>
                      <p className="text-dark-500 font-medium">ورود موفق به حساب کاربری</p>
                      <p className="text-dark-300 text-sm">از طریق تلفن همراه</p>
                    </div>
                    <p className="text-dark-300 text-sm">امروز، ساعت ۱۴:۳۰</p>
                  </div>
                  
                  <div className="p-4 flex justify-between items-center">
                    <div>
                      <p className="text-dark-500 font-medium">تغییر رمز عبور</p>
                      <p className="text-dark-300 text-sm">توسط خودتان</p>
                    </div>
                    <p className="text-dark-300 text-sm">۳ روز پیش</p>
                  </div>
                  
                  <div className="p-4 flex justify-between items-center">
                    <div>
                      <p className="text-dark-500 font-medium">ورود موفق به حساب کاربری</p>
                      <p className="text-dark-300 text-sm">از طریق تلفن همراه</p>
                    </div>
                    <p className="text-dark-300 text-sm">۷ روز پیش</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 