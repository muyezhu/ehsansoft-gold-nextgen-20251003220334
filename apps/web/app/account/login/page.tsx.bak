"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Navbar from "../../../components/Navbar";
import { useSupabase } from "../../../hooks/useSupabase";
import { AlertCircle, Loader2, Clock } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function LoginPage() {
  const { supabase } = useSupabase();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [phoneNumber, setPhoneNumber] = useState("");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [redirectPath, setRedirectPath] = useState<string | null>(null);

  // Check for session expiration and redirect path in URL parameters
  useEffect(() => {
    const expired = searchParams.get('expired') === 'true';
    const from = searchParams.get('from');
    
    if (expired) {
      setSessionExpired(true);
      // Save the path to redirect back to after login
      if (from) {
        setRedirectPath(from);
        localStorage.setItem('redirectAfterLogin', from);
      }
    }
  }, [searchParams]);

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    
    try {
      // Format phone number (ensure it includes country code)
      const formattedPhone = phoneNumber.startsWith('+') ? phoneNumber : `+98${phoneNumber.startsWith('0') ? phoneNumber.substring(1) : phoneNumber}`;
      
      // Send OTP via SMS using Supabase Auth
      const { error } = await supabase.auth.signInWithOtp({
        phone: formattedPhone,
      });
      
      if (error) throw error;
      
      setStep("otp");
    } catch (err: any) {
      console.error('Login error:', err);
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
      // Format phone number (ensure it includes country code)
      const formattedPhone = phoneNumber.startsWith('+') ? phoneNumber : `+98${phoneNumber.startsWith('0') ? phoneNumber.substring(1) : phoneNumber}`;
      
      // Verify OTP 
      const { error, data } = await supabase.auth.verifyOtp({
        phone: formattedPhone,
        token: otp.join(''),
        type: 'sms',
      });
      
      if (error) throw error;
      
      // Redirect to the saved path or dashboard
      const redirectTo = localStorage.getItem('redirectAfterLogin') || '/wallet/gold';
      localStorage.removeItem('redirectAfterLogin'); // Clear the saved path
      router.push(redirectTo);
    } catch (err: any) {
      console.error('OTP verification error:', err);
      setError(err.message || 'کد وارد شده صحیح نیست. لطفا مجددا تلاش کنید.');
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
              {step === "phone" ? "ورود به حساب کاربری" : "تایید کد یکبار مصرف"}
            </h2>
            <p className="mt-2 text-center text-sm text-dark-300">
              {step === "phone" 
                ? "لطفا شماره موبایل خود را وارد کنید"
                : `کد تایید به شماره ${phoneNumber} ارسال شد`
              }
            </p>
          </div>

          {/* Session expiration notification */}
          {sessionExpired && (
            <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 flex items-start gap-3">
              <Clock className="text-amber-600 w-5 h-5 mt-0.5 flex-shrink-0" />
              <div>
                <h3 className="text-amber-800 font-semibold">جلسه کاری شما منقضی شده است</h3>
                <p className="text-amber-700 text-sm mt-1">
                  به دلایل امنیتی، جلسه کاری شما منقضی شده است. لطفا مجددا وارد شوید تا بتوانید به فعالیت خود ادامه دهید.
                </p>
              </div>
            </div>
          )}

          {error && (
            <div className="bg-red-100 border border-red-300 rounded-xl p-4 flex items-center">
              <AlertCircle className="text-red-500 w-5 h-5 ml-3 flex-shrink-0" />
              <p className="text-red-600 text-sm">{error}</p>
            </div>
          )}

          {step === "phone" ? (
            <form className="mt-8 space-y-6" onSubmit={handlePhoneSubmit}>
              <div className="rounded-lg shadow-sm -space-y-px">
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
              </div>

              <div>
                <button
                  type="submit"
                  disabled={isLoading || phoneNumber.length < 11}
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
            </form>
          ) : (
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
                    "ورود به حساب کاربری"
                  )}
                </button>
              </div>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => setStep("phone")}
                  className="text-primary hover:underline"
                >
                  بازگشت و ویرایش شماره موبایل
                </button>
              </div>
            </form>
          )}
        </div>
      </main>
    </>
  );
} 