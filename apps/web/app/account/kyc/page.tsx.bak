'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, CheckCircle, XCircle, AlertCircle, FileText } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { formatDate } from '@/lib/utils';
import { useAuth0 } from '@/hooks/useAuth0';
import { getUserKycStatus } from '@/lib/api/kyc';
import SumSubWebSdk from "@sumsub/websdk-react";
import { toast } from '@/components/ui/use-toast';

// Define status components and messages
const statusComponents = {
  'NOT_SUBMITTED': {
    badge: <Badge variant="outline">ثبت نشده</Badge>,
    icon: <FileText className="h-8 w-8 text-gray-400" />,
    title: 'احراز هویت شما ثبت نشده است',
    description: 'برای استفاده از همه امکانات سایت، لطفاً فرم احراز هویت را تکمیل کنید.',
    color: 'text-gray-500',
  },
  'PENDING': {
    badge: <Badge className="bg-yellow-100 text-yellow-800">در انتظار بررسی</Badge>,
    icon: <AlertCircle className="h-8 w-8 text-yellow-500" />,
    title: 'اطلاعات شما در حال بررسی است',
    description: 'اطلاعات شما توسط تیم پشتیبانی در حال بررسی است. این فرآیند ممکن است تا 24 ساعت طول بکشد.',
    color: 'text-yellow-500',
  },
  'VERIFIED': {
    badge: <Badge className="bg-green-100 text-green-800">تایید شده</Badge>,
    icon: <CheckCircle className="h-8 w-8 text-green-500" />,
    title: 'احراز هویت شما تایید شده است',
    description: 'شما می‌توانید از تمامی امکانات سایت استفاده کنید.',
    color: 'text-green-500',
  },
  'REJECTED': {
    badge: <Badge className="bg-red-100 text-red-800">رد شده</Badge>,
    icon: <XCircle className="h-8 w-8 text-red-500" />,
    title: 'احراز هویت شما رد شده است',
    description: 'لطفاً اطلاعات خود را اصلاح و مجدداً ارسال کنید.',
    color: 'text-red-500',
  },
};

export default function KycPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading, getAccessTokenSilently } = useAuth0();
  const [status, setStatus] = useState<'NOT_SUBMITTED' | 'PENDING' | 'VERIFIED' | 'REJECTED'>('NOT_SUBMITTED');
  const [rejectionReason, setRejectionReason] = useState<string | undefined>(undefined);
  const [lastUpdated, setLastUpdated] = useState<string | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [applicantEmail, setApplicantEmail] = useState<string | null>(null);
  const [applicantId, setApplicantId] = useState<string | null>(null);
  const [pollingInterval, setPollingInterval] = useState<NodeJS.Timeout | null>(null);
  
  // Fetch KYC status
  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      fetchKycStatus();
    }
  }, [authLoading, isAuthenticated]);

  // Set up polling for KYC status when in PENDING state
  useEffect(() => {
    if (status === 'PENDING' && !pollingInterval) {
      const interval = setInterval(() => fetchKycStatus(), 10000); // Poll every 10 seconds
      setPollingInterval(interval);
    } else if (status !== 'PENDING' && pollingInterval) {
      clearInterval(pollingInterval);
      setPollingInterval(null);
    }

    return () => {
      if (pollingInterval) {
        clearInterval(pollingInterval);
      }
    };
  }, [status]);

  const fetchKycStatus = async () => {
    setIsLoading(true);
    try {
      const response = await getUserKycStatus();
      setStatus(response.status);
      setRejectionReason(response.rejection_reason);
      setLastUpdated(response.last_updated);
      
      // If not verified, get access token for SumSub WebSDK
      if (response.status !== 'VERIFIED' && !accessToken) {
        getAccessTokenForSumSub();
      }
    } catch (error) {
      console.error('Failed to fetch KYC status:', error);
      toast({
        title: 'خطا',
        description: 'دریافت وضعیت احراز هویت با خطا مواجه شد.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getAccessTokenForSumSub = async () => {
    try {
      if (!user?.email) {
        throw new Error('User email not available');
      }
      
      // Set applicant email for SumSub WebSDK
      setApplicantEmail(user.email);
      
      // Get access token from backend
      const response = await fetch('/api/kyc/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ level_name: 'basic-kyc' }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to get access token');
      }
      
      const data = await response.json();
      setAccessToken(data.token);
      setApplicantId(data.applicant_id);
    } catch (error) {
      console.error('Failed to get SumSub access token:', error);
      toast({
        title: 'خطا',
        description: 'دریافت توکن احراز هویت با خطا مواجه شد.',
        variant: 'destructive',
      });
    }
  };

  // Handlers for SumSub WebSDK events
  const sumsubHandlers = {
    onMessage: (type: string, payload: any) => {
      console.log('SumSub message:', type, payload);
    },
    onError: (error: any) => {
      console.error('SumSub error:', error);
      toast({
        title: 'خطا',
        description: 'خطا در فرآیند احراز هویت.',
        variant: 'destructive',
      });
    },
    onReady: () => {
      console.log('SumSub SDK is ready');
    },
    onInitialized: () => {
      console.log('SumSub SDK initialized');
    },
    onTokenExpired: () => {
      console.log('SumSub token expired, refreshing...');
      getAccessTokenForSumSub();
    },
    onApplicantSubmitted: (applicantId: string) => {
      console.log('Applicant submitted:', applicantId);
      toast({
        title: 'موفقیت‌آمیز',
        description: 'اطلاعات هویتی شما با موفقیت ارسال شد و در انتظار بررسی است.',
      });
      setStatus('PENDING');
      setLastUpdated(new Date().toISOString());
    },
    onApplicantResubmitted: (applicantId: string) => {
      console.log('Applicant resubmitted:', applicantId);
      toast({
        title: 'موفقیت‌آمیز',
        description: 'اطلاعات هویتی شما با موفقیت مجدداً ارسال شد و در انتظار بررسی است.',
      });
      setStatus('PENDING');
      setLastUpdated(new Date().toISOString());
    },
  };

  const { badge, icon, title, description, color } = statusComponents[status];

  if (isLoading && authLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    router.push('/auth/login');
    return null;
  }

  return (
    <div className="container max-w-3xl px-4 py-8 mx-auto">
      <h1 className="text-3xl font-bold mb-6">احراز هویت</h1>
      
      <Card className="mb-8">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>وضعیت احراز هویت</CardTitle>
            <CardDescription>وضعیت فعلی احراز هویت شما</CardDescription>
          </div>
          {badge}
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row items-center gap-4 mb-4">
            <div className={`rounded-full p-3 ${color} bg-opacity-10`}>
              {icon}
            </div>
            <div>
              <h3 className="text-lg font-semibold">{title}</h3>
              <p className="text-sm text-gray-500">{description}</p>
              {lastUpdated && (
                <p className="text-xs text-gray-400 mt-2">
                  آخرین بروزرسانی: {formatDate(new Date(lastUpdated))}
                </p>
              )}
            </div>
          </div>
          
          {rejectionReason && status === 'REJECTED' && (
            <Alert variant="destructive" className="mt-4">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>دلیل رد درخواست</AlertTitle>
              <AlertDescription>{rejectionReason}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
      
      {status !== 'VERIFIED' && (
        <Card>
          <CardHeader>
            <CardTitle>احراز هویت آنلاین</CardTitle>
            <CardDescription>
              لطفاً مدارک هویتی خود را آپلود کنید. این فرآیند امن بوده و اطلاعات شما محرمانه باقی می‌ماند.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="mb-4">
              <p className="text-sm text-gray-500 mb-2">
                برای ادامه نیاز به موارد زیر دارید:
              </p>
              <ul className="list-disc list-inside space-y-1 text-sm text-gray-500">
                <li>کارت شناسایی معتبر یا گذرنامه</li>
                <li>دسترسی به دوربین برای تأیید چهره</li>
              </ul>
            </div>
            
            <Separator className="my-4" />
            
            {isLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : accessToken ? (
              <div className="min-h-[500px]">
                <SumSubWebSdk
                  accessToken={accessToken}
                  expirationHandler={() => getAccessTokenForSumSub()}
                  config={{
                    lang: "fa",
                    email: applicantEmail || "",
                    uiConf: {
                      customCssStr: `
                        .sns-webfsdk-document-selector-tile-title {
                          font-family: 'IRANSans', sans-serif;
                        }
                        .sns-webfsdk-global-header-title {
                          font-family: 'IRANSans', sans-serif;
                        }
                        .sns-webfsdk-document-selector-basic-tile-description {
                          font-family: 'IRANSans', sans-serif;
                        }
                      `
                    }
                  }}
                  options={{
                    addViewportTag: false,
                    adaptIframeHeight: true
                  }}
                  onMessage={(type: string, payload: any) => {
                    console.log('SumSub message:', type, payload);
                    if (type === "idCheck.applicantStatus") {
                      fetchKycStatus();
                    }
                    sumsubHandlers.onMessage(type, payload);
                  }}
                  onError={sumsubHandlers.onError}
                />
              </div>
            ) : (
              <div className="flex justify-center py-8">
                <Button onClick={getAccessTokenForSumSub}>
                  شروع احراز هویت
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
} 