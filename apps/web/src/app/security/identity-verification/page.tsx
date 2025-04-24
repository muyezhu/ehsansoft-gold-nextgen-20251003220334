"use client";

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { useAuth } from '@/hooks/useAuth';
import { Loader2, AlertCircle, CheckCircle, AlertTriangle, ArrowLeft } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useNotificationUpdates } from '@/lib/contexts/websocket';

// Types for SumSub SDK
declare global {
  interface Window {
    SNWidget?: {
      init: (params: any) => any;
    };
  }
}

export default function IdentityVerificationPage() {
  const { user, isLoading: authLoading, getToken } = useAuth();
  const router = useRouter();
  
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [kycStatus, setKycStatus] = useState<{
    is_verified: boolean;
    level: number;
    status: string;
    applicant_id: string | null;
    rejection_reason: string | null;
  } | null>(null);
  
  // Reference to the container for SumSub SDK
  const sumsubContainerRef = useRef<HTMLDivElement>(null);
  
  // Subscribe to notifications about KYC status changes
  useNotificationUpdates((message) => {
    if (message.type === 'notification' && message.notification_type === 'kyc') {
      // Reload KYC status when we receive a notification about it
      fetchKYCStatus();
    }
  });
  
  // Fetch KYC status on component mount
  useEffect(() => {
    if (!authLoading && user) {
      fetchKYCStatus();
    } else if (!authLoading && !user) {
      // Redirect to login if not authenticated
      router.push('/account/login');
    }
  }, [user, authLoading]);
  
  // Load SumSub SDK
  useEffect(() => {
    // Only load the SDK if we have an access token and the verification is not complete
    if (accessToken && kycStatus && kycStatus.status !== 'verified') {
      const script = document.createElement('script');
      script.src = 'https://api.sumsub.com/idensic/static/sumsub-kyc.js';
      script.async = true;
      script.onload = initSumSub;
      document.body.appendChild(script);
      
      return () => {
        document.body.removeChild(script);
      };
    }
  }, [accessToken, kycStatus]);
  
  // Initialize SumSub widget when the script is loaded
  const initSumSub = () => {
    if (!accessToken || !window.SNWidget || !sumsubContainerRef.current) return;
    
    try {
      window.SNWidget.init({
        selector: '#sumsub-container',
        accessToken: accessToken,
        uiConf: {
          customCssStr: `
            .app-container, body {
              direction: rtl;
              font-family: var(--font-vazirmatn);
            }
            .title {
              color: #2C353F;
            }
            .button--primary {
              background-color: #046BF9;
            }
          `,
          lang: 'fa',
          customTranslations: {
            fa: {
              common: {
                "next_step": "مرحله بعد",
                "previous_step": "مرحله قبل",
                "cancel": "لغو",
                "submit": "ثبت",
                "continue": "ادامه"
              },
              applicantForm: {
                "title": "اطلاعات شخصی",
                "first_name": "نام",
                "last_name": "نام خانوادگی",
                "phone": "شماره موبایل"
              }
            }
          }
        },
        onMessage: (type: string, payload: any) => {
          console.log('SumSub message:', type, payload);
          
          // When the applicant is approved or declined, refresh the status
          if (type === 'idCheck.applicantStatus' && 
             (payload.reviewStatus === 'approved' || payload.reviewStatus === 'declined')) {
            fetchKYCStatus();
          }
        },
        onError: (error: any) => {
          console.error('SumSub error:', error);
          setError('خطا در بارگذاری ویجت احراز هویت. لطفا مجددا تلاش کنید.');
        }
      });
    } catch (error) {
      console.error('Failed to initialize SumSub widget:', error);
      setError('خطا در بارگذاری ویجت احراز هویت. لطفا مجددا تلاش کنید.');
    }
  };
  
  // Fetch KYC status from API
  const fetchKYCStatus = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const token = await getToken();
      const response = await fetch('/api/v1/kyc/status', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to fetch KYC status');
      }
      
      const data = await response.json();
      setKycStatus(data);
      
      // If not verified yet, get access token for SumSub
      if (data.status !== 'verified') {
        await getAccessToken();
      }
    } catch (err) {
      console.error('Error fetching KYC status:', err);
      setError('خطا در دریافت وضعیت احراز هویت. لطفا مجددا تلاش کنید.');
    } finally {
      setIsLoading(false);
    }
  };
  
  // Get access token for SumSub SDK
  const getAccessToken = async () => {
    try {
      const token = await getToken();
      const response = await fetch('/api/v1/kyc/token', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          level_name: 'basic'
        })
      });
      
      if (!response.ok) {
        throw new Error('Failed to get access token');
      }
      
      const data = await response.json();
      setAccessToken(data.token);
    } catch (err) {
      console.error('Error getting access token:', err);
      setError('خطا در دریافت توکن دسترسی. لطفا مجددا تلاش کنید.');
    }
  };
  
  // Render loading state
  if (isLoading) {
    return (
      <div className="container max-w-3xl mx-auto px-4 py-8">
        <Card className="p-6 md:p-8">
          <div className="flex items-center justify-center flex-col min-h-[400px]">
            <Loader2 className="w-10 h-10 text-primary animate-spin mb-4" />
            <h2 className="text-xl font-bold text-dark-700 mb-2">در حال بارگذاری...</h2>
            <p className="text-dark-500">لطفا منتظر بمانید</p>
          </div>
        </Card>
      </div>
    );
  }
  
  // Render error state
  if (error) {
    return (
      <div className="container max-w-3xl mx-auto px-4 py-8">
        <Card className="p-6 md:p-8">
          <div className="flex items-center justify-center flex-col min-h-[400px]">
            <AlertCircle className="w-10 h-10 text-red-500 mb-4" />
            <h2 className="text-xl font-bold text-dark-700 mb-2">خطا در بارگذاری</h2>
            <p className="text-dark-500 mb-4">{error}</p>
            <Button onClick={fetchKYCStatus}>تلاش مجدد</Button>
          </div>
        </Card>
      </div>
    );
  }
  
  // Render verification status
  return (
    <div className="container max-w-3xl mx-auto px-4 py-8">
      <div className="mb-6">
        <Button
          variant="outline"
          className="flex items-center gap-2"
          onClick={() => router.push('/dashboard')}
        >
          <ArrowLeft className="w-4 h-4" />
          بازگشت به داشبورد
        </Button>
      </div>
      
      <h1 className="text-2xl font-bold text-dark-800 mb-6">احراز هویت</h1>
      
      {kycStatus?.status === 'verified' ? (
        <Card className="p-6 md:p-8 bg-green-50 border-green-200">
          <div className="flex items-center">
            <CheckCircle className="w-10 h-10 text-green-500 ml-4" />
            <div>
              <h2 className="text-xl font-bold text-dark-700 mb-1">احراز هویت شما تأیید شده است</h2>
              <p className="text-dark-500">
                اطلاعات هویتی شما با موفقیت تأیید شده و می‌توانید از تمامی امکانات پلتفرم استفاده کنید.
              </p>
            </div>
          </div>
        </Card>
      ) : kycStatus?.status === 'rejected' ? (
        <div className="space-y-6">
          <Card className="p-6 md:p-8 bg-amber-50 border-amber-200">
            <div className="flex items-center">
              <AlertTriangle className="w-10 h-10 text-amber-500 ml-4" />
              <div>
                <h2 className="text-xl font-bold text-dark-700 mb-1">احراز هویت تأیید نشد</h2>
                <p className="text-dark-500 mb-2">
                  متأسفانه اطلاعات هویتی شما تأیید نشده است. لطفا مجدداً تلاش کنید.
                </p>
                {kycStatus.rejection_reason && (
                  <div className="bg-white rounded-lg border border-amber-200 p-3 mt-2">
                    <p className="text-dark-600 font-medium">دلیل عدم تأیید:</p>
                    <p className="text-dark-500">{kycStatus.rejection_reason}</p>
                  </div>
                )}
              </div>
            </div>
          </Card>
          
          <Card className="p-6 md:p-8">
            <h2 className="text-xl font-bold text-dark-700 mb-4">تلاش مجدد برای احراز هویت</h2>
            {accessToken ? (
              <div id="sumsub-container" ref={sumsubContainerRef} className="min-h-[500px]" />
            ) : (
              <div className="flex justify-center p-6">
                <Button onClick={getAccessToken}>شروع مجدد احراز هویت</Button>
              </div>
            )}
          </Card>
        </div>
      ) : kycStatus?.status === 'pending' ? (
        <Card className="p-6 md:p-8 bg-blue-50 border-blue-200">
          <div className="flex items-center">
            <Loader2 className="w-10 h-10 text-blue-500 animate-spin ml-4" />
            <div>
              <h2 className="text-xl font-bold text-dark-700 mb-1">احراز هویت در حال بررسی است</h2>
              <p className="text-dark-500">
                اطلاعات هویتی شما ثبت شده و در حال بررسی است. این فرآیند ممکن است تا 48 ساعت کاری زمان ببرد.
                نتیجه بررسی از طریق ایمیل و پیامک به شما اطلاع داده خواهد شد.
              </p>
            </div>
          </div>
        </Card>
      ) : (
        <Card className="p-6 md:p-8">
          <h2 className="text-xl font-bold text-dark-700 mb-4">احراز هویت</h2>
          <p className="text-dark-500 mb-6">
            برای استفاده از امکانات کامل پلتفرم ملی‌گلد، لازم است هویت خود را تأیید کنید.
            این فرآیند شامل آپلود مدارک شناسایی و تصویر سلفی شما می‌باشد.
          </p>
          
          {accessToken ? (
            <div id="sumsub-container" ref={sumsubContainerRef} className="min-h-[500px]" />
          ) : (
            <div className="flex justify-center p-6">
              <Button onClick={getAccessToken}>شروع احراز هویت</Button>
            </div>
          )}
        </Card>
      )}
    </div>
  );
} 