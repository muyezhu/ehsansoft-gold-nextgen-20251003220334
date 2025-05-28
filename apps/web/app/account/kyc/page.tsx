'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { Badge } from '@/components/ui/badge';
import { Loader2, CheckCircle, XCircle, AlertCircle, FileText } from 'lucide-react';
import { formatDate } from '@/lib/utils';
import { useAuth } from '@/components/providers/AuthProvider';

// Define status types
type KycStatus = 'NOT_SUBMITTED' | 'PENDING' | 'VERIFIED' | 'REJECTED';

// Define mock KYC status response
const mockKycStatus = {
  status: 'NOT_SUBMITTED' as KycStatus,
  rejection_reason: undefined as string | undefined,
  last_updated: new Date().toISOString()
};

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
  const { isAuthenticated, user, isLoading: authLoading } = useAuth();
  const [status, setStatus] = useState<KycStatus>('NOT_SUBMITTED');
  const [rejectionReason, setRejectionReason] = useState<string | undefined>(undefined);
  const [lastUpdated, setLastUpdated] = useState<string | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();
  
  // Fetch KYC status
  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      fetchKycStatus();
    }
  }, [authLoading, isAuthenticated]);
  
  const fetchKycStatus = async () => {
    setIsLoading(true);
    try {
      // This would normally be an API call
      // const response = await getUserKycStatus();
      const response = mockKycStatus;
      
      setStatus(response.status);
      setRejectionReason(response.rejection_reason);
      setLastUpdated(response.last_updated);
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

  if (authLoading || isLoading) {
    return (
      <div className="container mx-auto py-16 flex flex-col items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
        <p className="text-gray-500">در حال بارگذاری...</p>
      </div>
    );
  }
  
  if (!isAuthenticated) {
    router.push('/auth/login');
    return null;
  }
  
  return (
    <div className="container mx-auto py-8">
      <h1 className="text-2xl font-bold mb-2">احراز هویت</h1>
      <p className="text-gray-500 mb-8">
        برای استفاده از تمامی امکانات سایت، لطفاً احراز هویت خود را تکمیل کنید.
      </p>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>وضعیت احراز هویت</CardTitle>
              <CardDescription>
                در این قسمت می‌توانید وضعیت احراز هویت خود را مشاهده کنید.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col items-center justify-center py-8">
                {statusComponents[status].icon}
                <h2 className={`text-xl font-bold mt-4 ${statusComponents[status].color}`}>
                  {statusComponents[status].title}
                </h2>
                <p className="text-gray-500 mt-2 text-center max-w-md">
                  {statusComponents[status].description}
                </p>
                <div className="mt-4">
                  {statusComponents[status].badge}
                </div>
                
                {status === 'REJECTED' && rejectionReason && (
                  <div className="bg-red-50 border border-red-200 rounded-md p-4 mt-6 max-w-md">
                    <div className="flex">
                      <AlertCircle className="h-4 w-4 text-red-500 mt-0.5 mr-2" />
                      <div>
                        <h3 className="text-sm font-medium text-red-800">دلیل رد درخواست</h3>
                        <p className="text-sm text-red-700 mt-1">{rejectionReason}</p>
                      </div>
                    </div>
                  </div>
                )}
                
                {lastUpdated && (
                  <p className="text-sm text-gray-400 mt-6">
                    آخرین بروزرسانی: {new Date(lastUpdated).toLocaleDateString('fa-IR')}
                  </p>
                )}
              </div>
            </CardContent>
            <CardFooter className="justify-center">
              <Button variant="default" onClick={() => router.push('/auth/login')}>
                بازگشت به پنل کاربری
              </Button>
            </CardFooter>
          </Card>
          
          <Card className="mt-8">
            <CardHeader>
              <CardTitle>ارسال مدارک هویتی</CardTitle>
              <CardDescription>
                این بخش به زودی فعال خواهد شد.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <p className="text-gray-500 mb-4">
                  در حال حاضر امکان ارسال مدارک هویتی از طریق سایت فراهم نیست.
                </p>
                <p className="text-gray-500">
                  لطفاً برای احراز هویت با پشتیبانی تماس بگیرید یا از طریق ایمیل مدارک خود را ارسال نمایید.
                </p>
              </div>
            </CardContent>
            <CardFooter className="justify-center">
              <Button variant="outline" onClick={() => router.push('/contact')}>
                تماس با پشتیبانی
              </Button>
            </CardFooter>
          </Card>
        </div>
        
        <div>
          <Card>
            <CardHeader>
              <CardTitle>راهنمای احراز هویت</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="font-semibold mb-2">چرا احراز هویت ضروری است؟</h3>
                <p className="text-gray-600 text-sm">
                  احراز هویت برای جلوگیری از کلاهبرداری، پولشویی و تضمین امنیت تراکنش‌های مالی ضروری است.
                </p>
              </div>
              
              <div className="border-t border-gray-200 pt-4">
                <h3 className="font-semibold mb-2">نکات مهم</h3>
                <ul className="text-gray-600 text-sm space-y-2">
                  <li className="flex items-start">
                    <CheckCircle className="h-4 w-4 text-green-500 mt-1 ml-2 flex-shrink-0" />
                    <span>تصاویر باید واضح، خوانا و بدون بازتاب نور باشند.</span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircle className="h-4 w-4 text-green-500 mt-1 ml-2 flex-shrink-0" />
                    <span>تمام اطلاعات مدرک باید قابل مشاهده باشد.</span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircle className="h-4 w-4 text-green-500 mt-1 ml-2 flex-shrink-0" />
                    <span>در عکس سلفی، چهره شما و مدرک باید کاملاً واضح باشند.</span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircle className="h-4 w-4 text-green-500 mt-1 ml-2 flex-shrink-0" />
                    <span>اطلاعات شخصی شما محرمانه باقی می‌ماند و تنها برای احراز هویت استفاده می‌شود.</span>
                  </li>
                </ul>
              </div>
              
              <div className="border-t border-gray-200 pt-4">
                <h3 className="font-semibold mb-2">مدت زمان بررسی</h3>
                <p className="text-gray-600 text-sm">
                  فرآیند بررسی احراز هویت معمولاً بین 1 تا 24 ساعت کاری زمان می‌برد.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
} 