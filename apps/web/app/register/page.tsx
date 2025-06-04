"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, User, ArrowRight } from "lucide-react";
import Navbar from "../../components/Navbar";
import { useSupabase } from "../../hooks/useSupabase";

// Validation schemas
const registerFormSchema = z.object({
  fullName: z.string().min(1, "لطفاً نام و نام خانوادگی خود را وارد کنید"),
  phoneNumber: z
    .string()
    .regex(/^\+?\d{10,15}$/, "لطفاً شماره موبایل معتبر وارد کنید"),
});

const otpFormSchema = z.object({
  otp: z.string().length(6, "کد تایید باید ۶ رقم باشد"),
});

type RegisterFormValues = z.infer<typeof registerFormSchema>;
type OtpFormValues = z.infer<typeof otpFormSchema>;

export default function RegisterPage() {
  const { supabase } = useSupabase();
  const router = useRouter();
  const [registeredPhone, setRegisteredPhone] = useState("");
  const [registeredName, setRegisteredName] = useState("");
  const [step, setStep] = useState<"form" | "otp">("form");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const registerForm = useForm<RegisterFormValues>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: { fullName: "", phoneNumber: "" },
  });

  const otpForm = useForm<OtpFormValues>({
    resolver: zodResolver(otpFormSchema),
    defaultValues: { otp: "" },
  });

  const handleFormSubmit = async (values: RegisterFormValues) => {
    setIsLoading(true);
    setError(null);

    try {
      // Format phone number (ensure it includes country code)
      const { fullName, phoneNumber } = values;
      const formattedPhone = phoneNumber.startsWith('+') ? phoneNumber : `+98${phoneNumber.startsWith('0') ? phoneNumber.substring(1) : phoneNumber}`;

      // Check if user already exists
      const { data, error: checkError } = await supabase
        .from('profiles')
        .select('id')
        .eq('phone', formattedPhone)
        .maybeSingle();
      
      if (data) {
        throw new Error("این شماره موبایل قبلاً ثبت شده است. لطفاً وارد شوید");
      }
      
      // Send OTP via API
      const response = await fetch("/api/auth/phone-register-send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, phone: formattedPhone }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "خطا در ارسال کد تایید");
      }
      
      // Send OTP via SMS using Supabase Auth
      // const { error } = await supabase.auth.signInWithOtp({
      //   phone: formattedPhone,
      // });

      // if (error) throw error;
      setRegisteredPhone(formattedPhone);
      setRegisteredName(fullName);
      setStep("otp");
      otpForm.reset();
    } catch (err: any) {
      console.error('Registration error:', err);
      setError(err.message || 'خطا در ارسال کد تایید. لطفا مجددا تلاش کنید.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpSubmit = async (values: OtpFormValues) => {
    setIsLoading(true);
    setError(null);

    try {
      const formattedPhone = registeredPhone.startsWith('+') ? registeredPhone : `+98${registeredPhone.startsWith('0') ? registeredPhone.substring(1) : registeredPhone}`;
      const enteredOtp = values.otp;

      // Verify OTP and complete registration via API
      const response = await fetch("/api/auth/phone-register-verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: formattedPhone,
          otp: enteredOtp,
          fullName: registeredName,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "خطا در تایید کد و تکمیل ثبت نام");
      }
      
      // Verify OTP 
      // const { error, data } = await supabase.auth.verifyOtp({
      //   phone: formattedPhone,
      //   token: otp.join(''),
      //   type: 'sms',
      // });
      
      // if (error) throw error;
      
      // Create profile
      // const userId = data.user?.id;
      
      // if (!userId) throw new Error("خطا در ایجاد حساب کاربری");
      
      // Create profile record
      // const { error: profileError } = await supabase
      //   .from('profiles')
      //   .insert({
      //     id: userId,
      //     full_name: fullName,
      //     phone: formattedPhone,
      //     created_at: new Date().toISOString()
      //   });
      
      // if (profileError) throw profileError;
      
      // Create initial wallet
      // const { error: walletError } = await supabase
      //   .from('wallets')
      //   .insert({
      //     user_id: userId,
      //     cash_balance: 0,
      //     gold_balance: 0,
      //     created_at: new Date().toISOString()
      //   });
      
      // if (walletError) throw walletError;
      
      // Redirect to onboarding or dashboard
      router.push('/dashboard');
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
    otpForm.setValue('otp', newOtp.join(''), { shouldValidate: true });
    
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
              {step === "form" ? "ثبت نام در ملی گلد" : "تایید کد یکبار مصرف"}
            </h2>
            <p className="mt-2 text-center text-sm text-dark-300">
              {step === "form" 
                ? "برای ایجاد حساب کاربری، اطلاعات زیر را وارد کنید"
                : `کد تایید به شماره ${registeredPhone} ارسال شد`
              }
            </p>
          </div>

          {error && (
            <div className="bg-red-100 border border-red-300 rounded-xl p-4 flex items-center">
              <AlertCircle className="text-red-500 w-5 h-5 ml-3 flex-shrink-0" />
              <p className="text-red-600 text-sm">{error}</p>
            </div>
          )}

          {step === "form" ? (
            <form className="mt-8 space-y-6" onSubmit={registerForm.handleSubmit(handleFormSubmit)}>
              <div className="space-y-4">
                <div>
                  <label htmlFor="fullName" className="text-dark-200 mb-2 block">
                    نام و نام خانوادگی
                  </label>
                  <input
                    id="fullName"
                    type="text"
                    className="bg-white w-full border border-[#ccc] rounded-xl h-12 px-4 focus:outline-none text-dark-400 placeholder:text-dark-900 placeholder:text-sm"
                    placeholder="نام و نام خانوادگی خود را وارد کنید"
                    {...registerForm.register("fullName")}
                  />
                  {registerForm.formState.errors.fullName && (
                    <p className="text-red-600 text-sm mt-1">
                      {registerForm.formState.errors.fullName.message}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="phoneNumber" className="text-dark-200 mb-2 block">
                    شماره موبایل
                  </label>
                  <input
                    id="phoneNumber"
                    type="text"
                    dir="ltr"
                    className="bg-white w-full border border-[#ccc] rounded-xl h-12 px-4 focus:outline-none text-dark-400 placeholder:text-dark-900 placeholder:text-sm"
                    placeholder="09xxxxxxxxx"
                    {...registerForm.register("phoneNumber")}
                  />
                  {registerForm.formState.errors.phoneNumber && (
                    <p className="text-red-600 text-sm mt-1">
                      {registerForm.formState.errors.phoneNumber.message}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <button
                  type="submit"
                  disabled={isLoading || !registerForm.formState.isValid}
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
                <p className="text-dark-300 text-sm">
                  قبلاً ثبت نام کرده‌اید؟{" "}
                  <Link href="/account/login" className="text-primary hover:underline">
                    ورود به حساب کاربری
                  </Link>
                </p>
              </div>
            </form>
          ) : (
            <form className="mt-8 space-y-6" onSubmit={otpForm.handleSubmit(handleOtpSubmit)}>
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
                {otpForm.formState.errors.otp && (
                  <p className="text-red-600 text-sm mt-1">
                    {otpForm.formState.errors.otp.message}
                  </p>
                )}
              </div>

              <div>
                <button
                  type="submit"
                  disabled={isLoading || !otpForm.formState.isValid}
                  className="bg-primary text-white text-center rounded-xl text-base py-3 w-full disabled:bg-gray-400 flex items-center justify-center"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-5 h-5 ml-2 animate-spin" />
                      در حال بررسی...
                    </>
                  ) : (
                    "تکمیل ثبت نام"
                  )}
                </button>
              </div>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => setStep("form")}
                  className="text-primary hover:underline flex items-center justify-center mx-auto"
                >
                  <ArrowRight className="w-4 h-4 ml-1" />
                  بازگشت و ویرایش اطلاعات
                </button>
              </div>
            </form>
          )}
        </div>
      </main>
    </>
  );
}
