"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, Mail, ArrowRight, Phone, Check } from "lucide-react";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";

type VerificationMethod = "email" | "phone";

export default function RegisterPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [verificationMethod, setVerificationMethod] = useState<VerificationMethod>("email");
  const [step, setStep] = useState<"form" | "otp">("form");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendCountdown, setResendCountdown] = useState(0);

  // Password validation
  const passwordValid = password.length >= 8;
  const passwordsMatch = password === confirmPassword;

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    
    try {
      // Validate inputs
      if (!fullName.trim()) {
        throw new Error("لطفاً نام و نام خانوادگی خود را وارد کنید");
      }
      
      if (verificationMethod === "email") {
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          throw new Error("لطفاً آدرس ایمیل معتبر وارد کنید");
        }
      } else {
        if (phoneNumber.length < 10) {
          throw new Error("لطفاً شماره موبایل معتبر وارد کنید");
        }
      }
      
      if (!passwordValid) {
        throw new Error("رمز عبور باید حداقل ۸ کاراکتر باشد");
      }
      
      if (!passwordsMatch) {
        throw new Error("رمز عبور و تکرار آن باید یکسان باشند");
      }
      
      // Format phone number (ensure it includes country code)
      const formattedPhone = verificationMethod === "phone" 
        ? (phoneNumber.startsWith('+') ? phoneNumber : `+98${phoneNumber.startsWith('0') ? phoneNumber.substring(1) : phoneNumber}`)
        : undefined;
      
      // Call our API endpoint for registration
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: verificationMethod === "email" ? email : undefined,
          phone: formattedPhone,
          full_name: fullName,
          password: password,
          verification_method: verificationMethod
        }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.detail || data.error || 'خطا در ثبت نام. لطفا مجددا تلاش کنید.');
      }
      
      // Move to OTP verification step
      setStep("otp");
      
      // Start countdown for resend button
      setResendCountdown(60);
      const interval = setInterval(() => {
        setResendCountdown(prev => {
          if (prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (err: any) {
      console.error('Registration error:', err);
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
      // Format contact information based on verification method
      const contactInfo = verificationMethod === "email" 
        ? { email } 
        : { phone: phoneNumber.startsWith('+') ? phoneNumber : `+98${phoneNumber.startsWith('0') ? phoneNumber.substring(1) : phoneNumber}` };
      
      // Call our API endpoint for OTP verification
      const response = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...contactInfo,
          code: otp.join(''),
          verification_method: verificationMethod
        }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.detail || data.error || 'کد وارد شده صحیح نیست. لطفا مجددا تلاش کنید.');
      }
      
      // Store authentication token
      if (typeof window !== 'undefined') {
        localStorage.setItem('accessToken', data.access_token);
      }
      
      // Redirect to dashboard or email verification page
      router.push(verificationMethod === "email" ? '/account/verify-email' : '/dashboard');
    } catch (err: any) {
      console.error('OTP verification error:', err);
      setError(err.message || 'کد وارد شده صحیح نیست. لطفا مجددا تلاش کنید.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (resendCountdown > 0) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      // Format contact information based on verification method
      const contactInfo = verificationMethod === "email" 
        ? { email } 
        : { phone: phoneNumber.startsWith('+') ? phoneNumber : `+98${phoneNumber.startsWith('0') ? phoneNumber.substring(1) : phoneNumber}` };
      
      // Call resend endpoint
      const response = await fetch('/api/auth/resend-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...contactInfo,
          verification_method: verificationMethod
        }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.detail || data.error || 'خطا در ارسال مجدد کد. لطفا مجددا تلاش کنید.');
      }
      
      // Start countdown again
      setResendCountdown(60);
      const interval = setInterval(() => {
        setResendCountdown(prev => {
          if (prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (err: any) {
      console.error('Resend code error:', err);
      setError(err.message || 'خطا در ارسال مجدد کد. لطفا مجددا تلاش کنید.');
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
    <main className="flex min-h-screen flex-col items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold text-center">
            {step === "form" ? "ثبت نام در ملی گلد" : "تایید کد یکبار مصرف"}
          </CardTitle>
          <CardDescription className="text-center">
            {step === "form" 
              ? "برای ایجاد حساب کاربری، اطلاعات زیر را وارد کنید"
              : verificationMethod === "email"
                ? `کد تایید به آدرس ${email} ارسال شد`
                : `کد تایید به شماره ${phoneNumber} ارسال شد`
            }
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-4 w-4 ml-2" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {step === "form" ? (
            <form className="space-y-4" onSubmit={handleFormSubmit}>
              <div className="space-y-2">
                <Label htmlFor="fullName">نام و نام خانوادگی</Label>
                <Input
                  id="fullName"
                  placeholder="نام و نام خانوادگی خود را وارد کنید"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
              
              <Tabs
                defaultValue="email"
                value={verificationMethod}
                onValueChange={(value) => setVerificationMethod(value as VerificationMethod)}
                className="w-full"
              >
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="email" className="flex items-center gap-2">
                    <Mail className="h-4 w-4" />
                    ایمیل
                  </TabsTrigger>
                  <TabsTrigger value="phone" className="flex items-center gap-2">
                    <Phone className="h-4 w-4" />
                    شماره موبایل
                  </TabsTrigger>
                </TabsList>
                
                <TabsContent value="email" className="mt-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">آدرس ایمیل</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="example@domain.com"
                      dir="ltr"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required={verificationMethod === "email"}
                    />
                  </div>
                </TabsContent>
                
                <TabsContent value="phone" className="mt-4">
                  <div className="space-y-2">
                    <Label htmlFor="phoneNumber">شماره موبایل</Label>
                    <Input
                      id="phoneNumber"
                      type="tel"
                      placeholder="09xxxxxxxxx"
                      dir="ltr"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      required={verificationMethod === "phone"}
                    />
                  </div>
                </TabsContent>
              </Tabs>
              
              <div className="space-y-2">
                <Label htmlFor="password">رمز عبور</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="حداقل ۸ کاراکتر"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                {password && (
                  <div className="text-xs flex items-center mt-1">
                    {passwordValid ? (
                      <Check className="h-3 w-3 text-green-500 ml-1" />
                    ) : (
                      <AlertCircle className="h-3 w-3 text-amber-500 ml-1" />
                    )}
                    <span className={passwordValid ? "text-green-600" : "text-amber-600"}>
                      حداقل ۸ کاراکتر
                    </span>
                  </div>
                )}
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">تکرار رمز عبور</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="رمز عبور را مجدداً وارد کنید"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
                {confirmPassword && (
                  <div className="text-xs flex items-center mt-1">
                    {passwordsMatch ? (
                      <Check className="h-3 w-3 text-green-500 ml-1" />
                    ) : (
                      <AlertCircle className="h-3 w-3 text-red-500 ml-1" />
                    )}
                    <span className={passwordsMatch ? "text-green-600" : "text-red-600"}>
                      تطابق رمز عبور
                    </span>
                  </div>
                )}
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={isLoading || !fullName || 
                  (verificationMethod === "email" ? !email : phoneNumber.length < 10) || 
                  !passwordValid || !passwordsMatch}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                    در حال ارسال...
                  </>
                ) : (
                  "دریافت کد تایید"
                )}
              </Button>
              
              <div className="text-center mt-4">
                <p className="text-sm text-gray-600">
                  قبلاً ثبت نام کرده‌اید؟{" "}
                  <Link href="/account/login" className="text-primary hover:underline font-medium">
                    ورود به حساب کاربری
                  </Link>
                </p>
              </div>
            </form>
          ) : (
            <form className="space-y-4" onSubmit={handleOtpSubmit}>
              <div className="space-y-2">
                <Label htmlFor="otp-0">کد تایید را وارد کنید</Label>
                <div className="flex justify-between gap-2 dir-ltr">
                  {otp.map((digit, index) => (
                    <Input
                      key={index}
                      id={`otp-${index}`}
                      type="text"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(index, e.target.value)}
                      className="w-10 h-12 text-center text-lg p-0"
                    />
                  ))}
                </div>
                
                <p className="text-sm text-gray-500 mt-2">
                  {resendCountdown > 0 
                    ? `امکان ارسال مجدد کد تا ${resendCountdown} ثانیه دیگر`
                    : "کد را دریافت نکرده‌اید؟"}
                  {" "}
                  <button
                    type="button"
                    onClick={handleResendCode}
                    className={`text-primary font-medium ${resendCountdown > 0 ? 'opacity-50 cursor-not-allowed' : 'hover:underline'}`}
                    disabled={resendCountdown > 0 || isLoading}
                  >
                    ارسال مجدد
                  </button>
                </p>
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={isLoading || otp.some(d => d === "")}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                    در حال بررسی...
                  </>
                ) : (
                  "تکمیل ثبت نام"
                )}
              </Button>

              <Button
                type="button"
                onClick={() => setStep("form")}
                variant="outline"
                className="w-full"
              >
                بازگشت به فرم ثبت نام
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
