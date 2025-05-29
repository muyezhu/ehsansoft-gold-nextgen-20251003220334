"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { useAuth } from '../../../hooks/useAuth';
import { Loader2, AlertCircle, CheckCircle, ArrowLeft } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Card } from '../../../components/ui/Card';

export default function MFASetupPage() {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();
  
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [mfaStatus, setMfaStatus] = useState<{ is_enrolled: boolean; methods: string[] }>({ 
    is_enrolled: false, 
    methods: [] 
  });
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null);
  const [verificationCode, setVerificationCode] = useState('');
  const [enrollmentId, setEnrollmentId] = useState<string | null>(null);
  
  // Fetch MFA status on component mount
  useEffect(() => {
    if (!authLoading && user) {
      fetchMFAStatus();
    } else if (!authLoading && !user) {
      // Redirect to login if not authenticated
      router.push('/login');
    }
  }, [user, authLoading]);
  
  // Fetch MFA status from API
  const fetchMFAStatus = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/security/mfa/status', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to fetch MFA status');
      }
      
      const data = await response.json();
      setMfaStatus(data);
    } catch (err) {
      setError('خطا در دریافت وضعیت احراز هویت دو مرحله‌ای');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };
  
  // Start MFA enrollment
  const startEnrollment = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/security/mfa', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          action: 'enable'
        })
      });
      
      if (!response.ok) {
        throw new Error('Failed to start MFA enrollment');
      }
      
      const data = await response.json();
      setQrCodeUrl(data.qr_code_url);
      
      // Save enrollment ID for later verification
      if (data.enrollment_details && data.enrollment_details.length > 0) {
        setEnrollmentId(data.enrollment_details[0].id);
      }
    } catch (err) {
      setError('خطا در شروع فرآیند فعال‌سازی احراز هویت دو مرحله‌ای');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };
  
  // Verify MFA setup with code
  const verifySetup = async () => {
    if (!verificationCode || verificationCode.length !== 6) {
      setError('کد تایید باید 6 رقم باشد');
      return;
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/security/mfa/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          code: verificationCode,
          enrollment_id: enrollmentId
        })
      });
      
      if (!response.ok) {
        throw new Error('Failed to verify MFA setup');
      }
      
      setSuccess('احراز هویت دو مرحله‌ای با موفقیت فعال شد');
      setQrCodeUrl(null);
      fetchMFAStatus(); // Refresh status
    } catch (err) {
      setError('کد تایید نامعتبر است');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };
  
  // Disable MFA
  const disableMFA = async () => {
    if (!confirm('آیا از غیرفعال‌سازی احراز هویت دو مرحله‌ای اطمینان دارید؟')) {
      return;
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      // Get the enrollment ID from status
      const enrollmentId = mfaStatus.methods.length > 0 ? mfaStatus.methods[0] : null;
      
      if (!enrollmentId) {
        throw new Error('No MFA enrollment found');
      }
      
      const response = await fetch('/api/security/mfa', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          action: 'disable',
          enrollment_id: enrollmentId
        })
      });
      
      if (!response.ok) {
        throw new Error('Failed to disable MFA');
      }
      
      setSuccess('احراز هویت دو مرحله‌ای با موفقیت غیرفعال شد');
      fetchMFAStatus(); // Refresh status
    } catch (err) {
      setError('خطا در غیرفعال‌سازی احراز هویت دو مرحله‌ای');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };
  
  if (authLoading || isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
        <p className="mt-4 text-lg">در حال بارگذاری...</p>
      </div>
    );
  }
  
  return (
    <div className="container max-w-4xl mx-auto py-8 px-4">
      <div className="flex items-center mb-8">
        <Button variant="ghost" onClick={() => router.push('/security')} className="ml-2">
          <ArrowLeft className="ml-2" />
          بازگشت
        </Button>
        <h1 className="text-2xl font-bold">تنظیمات احراز هویت دو مرحله‌ای</h1>
      </div>
      
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6 flex items-start">
          <AlertCircle className="w-5 h-5 ml-2 mt-0.5" />
          <p>{error}</p>
        </div>
      )}
      
      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg mb-6 flex items-start">
          <CheckCircle className="w-5 h-5 ml-2 mt-0.5" />
          <p>{success}</p>
        </div>
      )}
      
      <Card className="p-6 mb-8">
        <h2 className="text-xl font-semibold mb-4">وضعیت احراز هویت دو مرحله‌ای</h2>
        <div className="flex items-center mb-6">
          <div className={`w-4 h-4 rounded-full mr-2 ${mfaStatus.is_enrolled ? 'bg-green-500' : 'bg-red-500'}`}></div>
          <p className="text-lg">
            {mfaStatus.is_enrolled ? 'فعال' : 'غیرفعال'}
          </p>
        </div>
        
        {mfaStatus.is_enrolled ? (
          <div>
            <p className="mb-4">
              احراز هویت دو مرحله‌ای برای حساب شما فعال است. این قابلیت امنیت حساب شما را افزایش می‌دهد.
            </p>
            <Button variant="destructive" onClick={disableMFA} disabled={isLoading}>
              {isLoading ? <Loader2 className="w-4 h-4 ml-2 animate-spin" /> : null}
              غیرفعال‌سازی
            </Button>
          </div>
        ) : (
          <div>
            <p className="mb-4">
              با فعال‌سازی احراز هویت دو مرحله‌ای، برای ورود به حساب کاربری علاوه بر رمز عبور به یک کد یکبار مصرف نیاز خواهید داشت.
            </p>
            <Button variant="primary" onClick={startEnrollment} disabled={isLoading || !!qrCodeUrl}>
              {isLoading ? <Loader2 className="w-4 h-4 ml-2 animate-spin" /> : null}
              فعال‌سازی
            </Button>
          </div>
        )}
      </Card>
      
      {qrCodeUrl && (
        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4">فعال‌سازی احراز هویت دو مرحله‌ای</h2>
          <div className="flex flex-col md:flex-row items-center">
            <div className="mb-6 md:mb-0 md:ml-8">
              <p className="mb-4">
                ۱. اپلیکیشن Google Authenticator را روی گوشی خود نصب کنید.
              </p>
              <p className="mb-4">
                ۲. کد QR زیر را با اپلیکیشن اسکن کنید.
              </p>
              <p className="mb-6">
                ۳. کد تایید ۶ رقمی که در اپلیکیشن نمایش داده می‌شود را وارد کنید.
              </p>
              
              <div className="flex">
                <Input
                  type="text"
                  placeholder="کد تایید ۶ رقمی"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  className="ml-4 ltr text-center"
                  maxLength={6}
                />
                <Button 
                  variant="primary" 
                  onClick={verifySetup} 
                  disabled={isLoading || verificationCode.length !== 6}
                >
                  {isLoading ? <Loader2 className="w-4 h-4 ml-2 animate-spin" /> : null}
                  تایید
                </Button>
              </div>
            </div>
            
            <div className="border border-gray-200 p-4 rounded-md bg-white">
              {qrCodeUrl && (
                <Image
                  src={qrCodeUrl}
                  alt="QR Code for MFA setup"
                  width={200}
                  height={200}
                  unoptimized
                />
              )}
            </div>
          </div>
        </Card>
      )}
    </div>
  );
} 