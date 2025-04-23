"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, ArrowRight, Key } from "lucide-react";
import Navbar from "../../../components/Navbar";
import { useSupabase } from "../../../hooks/useSupabase";

export default function ForgetPasswordPage() {
  const { supabase } = useSupabase();
  const router = useRouter();
  const [phoneNumber, setPhoneNumber] = useState("");
  const [step, setStep] = useState<"phone" | "otp" | "newPassword">("phone");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    
    try {
      if (phoneNumber.length < 10) {
        throw new Error("لطفاً شماره موبایل معتبر وارد کنید");
      }
      
      // Format phone number (ensure it includes country code)
      const formattedPhone = phoneNumber.startsWith('+') ? phoneNumber : `+98${phoneNumber.startsWith('0') ? phoneNumber.substring(1) : phoneNumber}`;
      
      // Check if user exists
      const { data: userData, error: userError } = await supabase
        .from('profiles')
        .select('id')
        .eq('phone', formattedPhone)
        .maybeSingle();
      
      if (!userData) {
        throw new Error("کاربری با این شماره موبایل یافت نشد");
      }
      
      // Send OTP via SMS using Supabase Auth
      const { error } = await supabase.auth.signInWithOtp({
        phone: formattedPhone,
      });
      
      if (error) throw error;
      
      setStep("otp");
    } catch (err: any) {
      console.error('Phone verification error:', err);
      setError(err.message || 'خطا در ارسال کد تایید. لطفا مجددا تلاش کنید.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    
    try {
      // Format phone number
      const formattedPhone = phoneNumber.startsWith('+') ? phoneNumber : `+98${phoneNumber.startsWith('0') ? phoneNumber.substring(1) : phoneNumber}`;
      
      // Verify OTP 
      const { error } = await supabase.auth.verifyOtp({
        phone: formattedPhone,
        token: otp.join(''),
        type: 'sms',
      });
      
      if (error) throw error;
      
      // Move to password reset step
      setStep("newPassword");
    } catch (err: any) {
      console.error('OTP verification error:', err);
      setError(err.message || 'کد وارد شده صحیح نیست. لطفا مجددا تلاش کنید.');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    
    try {
      // Validate password
      if (newPassword.length < 6) {
        throw new Error("رمز عبور باید حداقل ۶ کاراکتر باشد");
      }
      
      if (newPassword !== confirmPassword) {
        throw new Error("تکرار رمز عبور مطابقت ندارد");
      }
      
      // Format phone number
      const formattedPhone = phoneNumber.startsWith('+') ? phoneNumber : `+98${phoneNumber.startsWith('0') ? phoneNumber.substring(1) : phoneNumber}`;
      
      // Get user session
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        throw new Error("جلسه کاربری منقضی شده است. لطفا مجددا تلاش کنید");
      }
      
      // Update password
      const { error: passwordError } = await supabase.auth.updateUser({
        password: newPassword
      });
      
      if (passwordError) throw passwordError;
      
      setSuccess("رمز عبور با موفقیت تغییر یافت");
      
      // Redirect to login after 3 seconds
      setTimeout(() => {
        router.push('/account/login');
      }, 3000);
    } catch (err: any) {
      console.error('Password reset error:', err);
      setError(err.message || 'خطا در تغییر رمز عبور. لطفا مجددا تلاش کنید.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    // Only allow numbers
    if (value && !/^\d+$/.test(value)) return;
    
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    
    // Auto-focus next input
    if (value && index < 5) {
      const nextInput = document.getElementById(`otp-${index + 1}`);
      if (nextInput) nextInput.focus();
    }
  };

  return (
    <>
      <Navbar />
      <main className="flex min-h-screen flex-col items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
          <div>
            <h2 className="mt-6 text-center text-3xl font-bold text-primary">
              {step === "phone" ? "بازیابی رمز عبور" : 
               step === "otp" ? "تایید کد یکبار مصرف" : 
               "تعیین رمز عبور جدید"}
            </h2>
            <p className="mt-2 text-center text-sm text-dark-300">
              {step === "phone" 
                ? "برای بازیابی رمز عبور، شماره موبایل خود را وارد کنید"
                : step === "otp"
                ? `کد تایید به شماره ${phoneNumber} ارسال شد`
                : "لطفاً رمز عبور جدید خود را وارد کنید"
              }
            </p>
          </div>

          {error && (
            <div className="bg-red-100 border border-red-300 rounded-xl p-4 flex items-center">
              <AlertCircle className="text-red-500 w-5 h-5 ml-3 flex-shrink-0" />
              <p className="text-red-600 text-sm">{error}</p>
            </div>
          )}

          {success && (
            <div className="bg-green-100 border border-green-300 rounded-xl p-4 flex items-center">
              <Key className="text-green-500 w-5 h-5 ml-3 flex-shrink-0" />
              <p className="text-green-600 text-sm">{success}</p>
            </div>
          )}

          {step === "phone" ? (
            <form className="mt-8 space-y-6" onSubmit={handlePhoneSubmit}>
              <div>
                <label htmlFor="phoneNumber" className="text-dark-200 mb-2 block">
                  شماره موبایل
                </label>
                <input
                  id="phoneNumber"
                  name="phoneNumber"
                  type="text"
                  required
                  dir="ltr"
                  className="bg-white w-full border border-[#ccc] rounded-xl h-12 px-4 focus:outline-none text-dark-400 placeholder:text-dark-900 placeholder:text-sm"
                  placeholder="09xxxxxxxxx"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                />
              </div>

              <div>
                <button
                  type="submit"
                  disabled={isLoading || phoneNumber.length < 10}
                  className="bg-primary text-white text-center rounded-xl text-base py-3 w-full disabled:bg-gray-400 flex items-center justify-center"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-5 h-5 ml-2 animate-spin" />
                      در حال ارسال...
                    </>
                  ) : (
                    "دریافت کد تایید"
                  )}
                </button>
              </div>
              
              <div className="text-center">
                <Link href="/account/login" className="text-primary hover:underline">
                  بازگشت به صفحه ورود
                </Link>
              </div>
            </form>
          ) : step === "otp" ? (
            <form className="mt-8 space-y-6" onSubmit={handleOtpSubmit}>
              <div>
                <label htmlFor="otp-0" className="text-dark-200 mb-2 block">
                  کد تایید
                </label>
                <div className="flex justify-between gap-2 dir-ltr">
                  {otp.map((digit, index) => (
                    <input
                      key={index}
                      id={`otp-${index}`}
                      type="text"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(index, e.target.value)}
                      className="bg-white w-12 h-12 border border-[#ccc] rounded-xl text-center text-xl focus:outline-none text-dark-400"
                    />
                  ))}
                </div>
              </div>

              <div>
                <button
                  type="submit"
                  disabled={isLoading || otp.some(d => d === "")}
                  className="bg-primary text-white text-center rounded-xl text-base py-3 w-full disabled:bg-gray-400 flex items-center justify-center"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-5 h-5 ml-2 animate-spin" />
                      در حال بررسی...
                    </>
                  ) : (
                    "تایید کد"
                  )}
                </button>
              </div>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => setStep("phone")}
                  className="text-primary hover:underline flex items-center justify-center mx-auto"
                >
                  <ArrowRight className="w-4 h-4 ml-1" />
                  بازگشت و ویرایش شماره موبایل
                </button>
              </div>
            </form>
          ) : (
            <form className="mt-8 space-y-6" onSubmit={handlePasswordSubmit}>
              <div className="space-y-4">
                <div>
                  <label htmlFor="newPassword" className="text-dark-200 mb-2 block">
                    رمز عبور جدید
                  </label>
                  <input
                    id="newPassword"
                    name="newPassword"
                    type="password"
                    required
                    className="bg-white w-full border border-[#ccc] rounded-xl h-12 px-4 focus:outline-none text-dark-400"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                  <p className="text-xs text-dark-300 mt-1">رمز عبور باید حداقل ۶ کاراکتر باشد</p>
                </div>
                
                <div>
                  <label htmlFor="confirmPassword" className="text-dark-200 mb-2 block">
                    تکرار رمز عبور جدید
                  </label>
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    required
                    className="bg-white w-full border border-[#ccc] rounded-xl h-12 px-4 focus:outline-none text-dark-400"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <button
                  type="submit"
                  disabled={isLoading || !newPassword || !confirmPassword}
                  className="bg-primary text-white text-center rounded-xl text-base py-3 w-full disabled:bg-gray-400 flex items-center justify-center"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-5 h-5 ml-2 animate-spin" />
                      در حال پردازش...
                    </>
                  ) : (
                    "تغییر رمز عبور"
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </main>
    </>
  );
}
