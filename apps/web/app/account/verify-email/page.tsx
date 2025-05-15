"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Loader2, Mails, ArrowRight, RefreshCw } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function VerifyEmailPage() {
  const router = useRouter();
  const [emailVerified, setEmailVerified] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendCountdown, setResendCountdown] = useState(0);
  const [userEmail, setUserEmail] = useState<string>("");

  useEffect(() => {
    async function checkVerificationStatus() {
      try {
        // Get auth token from localStorage
        const token = localStorage.getItem("accessToken");
        
        if (!token) {
          // Redirect to login if no token
          router.push("/account/login");
          return;
        }
        
        // Make API call to check verification status
        const response = await fetch('/api/auth/verification-status', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        
        const data = await response.json();
        
        if (!response.ok) {
          throw new Error(data.error || "Failed to check verification status");
        }
        
        // Set verification status and user email
        setEmailVerified(data.isVerified);
        setUserEmail(data.email || "");
        
        // If verified, redirect after a short delay
        if (data.isVerified) {
          setTimeout(() => {
            router.push("/dashboard");
          }, 3000);
        }
      } catch (err: any) {
        console.error("Error checking verification status:", err);
        setError(err.message || "Failed to check verification status");
      } finally {
        setIsLoading(false);
      }
    }
    
    checkVerificationStatus();
  }, [router]);
  
  const handleResendVerification = async () => {
    if (resendCountdown > 0) return;
    
    setIsResending(true);
    setError(null);
    
    try {
      const response = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: userEmail,
          verification_method: 'email'
        }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || data.detail || "Failed to resend verification email");
      }
      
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
      console.error("Error resending verification:", err);
      setError(err.message || "Failed to resend verification email");
    } finally {
      setIsResending(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold text-center">
            تایید ایمیل
          </CardTitle>
          <CardDescription className="text-center">
            {emailVerified 
              ? "ایمیل شما با موفقیت تایید شد" 
              : "برای ادامه، لطفاً ایمیل خود را تایید کنید"}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-4 w-4 ml-2" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {isLoading ? (
            <div className="flex flex-col items-center justify-center text-center py-8">
              <Loader2 className="w-12 h-12 text-primary animate-spin mb-4" />
              <p className="text-gray-600">در حال بررسی وضعیت ایمیل شما...</p>
            </div>
          ) : emailVerified ? (
            <div className="flex flex-col items-center justify-center text-center py-8">
              <CheckCircle2 className="w-16 h-16 text-green-500 mb-4" />
              <h3 className="text-xl font-semibold text-green-600 mb-2">
                ایمیل شما تایید شد!
              </h3>
              <p className="text-gray-600 mb-6">
                در حال انتقال به پنل کاربری...
              </p>
              <Button 
                onClick={() => router.push("/dashboard")}
                className="flex items-center justify-center"
              >
                ورود به پنل کاربری
                <ArrowRight className="w-4 h-4 mr-2" />
              </Button>
            </div>
          ) : (
            <div className="space-y-6 py-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-start">
                <Mails className="text-blue-500 w-5 h-5 mt-1 ml-3 flex-shrink-0" />
                <div>
                  <p className="text-blue-800 text-sm mb-1">
                    ایمیل تایید به آدرس <span className="font-semibold">{userEmail}</span> ارسال شده است.
                  </p>
                  <p className="text-blue-700 text-sm">
                    لطفاً صندوق ورودی و پوشه اسپم خود را بررسی کنید.
                  </p>
                </div>
              </div>
              
              <div className="space-y-3">
                <Button
                  onClick={handleResendVerification}
                  disabled={isResending || resendCountdown > 0}
                  variant="outline"
                  className="w-full"
                >
                  {isResending ? (
                    <>
                      <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                      در حال ارسال مجدد...
                    </>
                  ) : resendCountdown > 0 ? (
                    <>
                      <RefreshCw className="w-4 h-4 ml-2" />
                      ارسال مجدد ({resendCountdown} ثانیه)
                    </>
                  ) : (
                    <>
                      <RefreshCw className="w-4 h-4 ml-2" />
                      ارسال مجدد ایمیل تایید
                    </>
                  )}
                </Button>
                
                <Button
                  onClick={() => {
                    // Force reload verification status
                    setIsLoading(true);
                    setError(null);
                    window.location.reload();
                  }}
                  className="w-full"
                >
                  بررسی مجدد وضعیت تایید
                </Button>
              </div>
              
              <div className="text-center mt-6">
                <p className="text-sm text-gray-600">
                  می‌خواهید به صفحه ورود بازگردید؟{" "}
                  <Link href="/account/login" className="text-primary hover:underline font-medium">
                    ورود به حساب کاربری
                  </Link>
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  );
} 