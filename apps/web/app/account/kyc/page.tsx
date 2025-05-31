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
import { useState, useEffect, useCallback } from 'react'; // Added useCallback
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
import { useApiClient, type KycStatusResponse, type KycSubmissionResponse } from '@/hooks/useApiClient'; // Updated import
import { FileUp, ShieldCheck, UserCheck } from 'lucide-react'; // Added icons

// Mock KYC status response - Removed
// const mockKycStatus = { ... };

// Define status components and messages
// Using a more flexible string index for status to accommodate backend statuses
const statusComponents: Record<string, {
  badge: JSX.Element;
  icon: JSX.Element;
  title: string;
  description: string;
  color: string;
}> = {
  'NOT_SUBMITTED': {
    badge: <Badge variant="outline">ثبت نشده</Badge>,
    icon: <FileText className="h-8 w-8 text-gray-400" />,
    title: 'احراز هویت شما ثبت نشده است',
    description: 'برای استفاده از همه امکانات سایت، لطفاً فرم احراز هویت را تکمیل کنید.',
    color: 'text-gray-500',
  },
  'INIT': { // Assuming INIT is similar to NOT_SUBMITTED from a user perspective
    badge: <Badge variant="outline">شروع نشده</Badge>,
    icon: <FileText className="h-8 w-8 text-gray-400" />,
    title: 'فرآیند احراز هویت شروع نشده',
    description: 'لطفاً برای شروع فرآیند احراز هویت، مدارک خود را ارسال کنید.',
    color: 'text-gray-500',
  },
  'PENDING': {
    badge: <Badge className="bg-yellow-100 text-yellow-800">در انتظار بررسی</Badge>,
    icon: <AlertCircle className="h-8 w-8 text-yellow-500" />,
    title: 'اطلاعات شما در حال بررسی است',
    description: 'اطلاعات شما توسط تیم پشتیبانی در حال بررسی است. این فرآیند ممکن است تا ۲۴ ساعت طول بکشد.',
    color: 'text-yellow-500',
  },
  'PROCESSING': { // Assuming PROCESSING is similar to PENDING
    badge: <Badge className="bg-yellow-100 text-yellow-800">در حال پردازش</Badge>,
    icon: <AlertCircle className="h-8 w-8 text-yellow-500" />,
    title: 'اطلاعات شما در حال پردازش است',
    description: 'سیستم در حال پردازش اطلاعات هویتی شما می‌باشد.',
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
  'DEFAULT': { // Fallback for unknown statuses
    badge: <Badge variant="secondary">نامشخص</Badge>,
    icon: <AlertCircle className="h-8 w-8 text-gray-400" />,
    title: 'وضعیت احراز هویت نامشخص',
    description: 'برای اطلاعات بیشتر با پشتیبانی تماس بگیرید.',
    color: 'text-gray-500',
  }
};

export default function KycPage() {
  const router = useRouter();
  const { getKycStatus, submitKycDocuments, isAuthenticated, isLoadingSession } = useApiClient(); // Added submitKycDocuments
  const [kycData, setKycData] = useState<KycStatusResponse | null>(null);
  const [isLoadingKyc, setIsLoadingKyc] = useState<boolean>(true);
  const [kycError, setKycError] = useState<string | null>(null);
  const { toast } = useToast();

  // New state for form file inputs
  const [idFrontFile, setIdFrontFile] = useState<File | null>(null);
  const [idBackFile, setIdBackFile] = useState<File | null>(null); // Optional
  const [selfieFile, setSelfieFile] = useState<File | null>(null);
  const [isSubmittingKyc, setIsSubmittingKyc] = useState<boolean>(false);
  
  const loadKycData = useCallback(async () => {
    if (!isAuthenticated) {
      setIsLoadingKyc(false); // Not loading KYC if user isn't authenticated
      return;
    }
    setIsLoadingKyc(true);
    setKycError(null);
    try {
      const data = await getKycStatus();
      if (data) {
        setKycData(data);
      } else {
        // If API returns null, treat as NOT_SUBMITTED or show specific error
        setKycData({ status: 'NOT_SUBMITTED', rejection_reason: null, last_updated: null, level_name: null });
        // setKycError("Could not retrieve KYC status details."); // Or a more specific message
      }
    } catch (error: any) {
      console.error('Failed to fetch KYC status:', error);
      setKycError(error.message || 'دریافت وضعیت احراز هویت با خطا مواجه شد.');
      setKycData({ status: 'NOT_SUBMITTED', rejection_reason: null, last_updated: null, level_name: null }); // Fallback on error
    } finally {
      setIsLoadingKyc(false);
    }
  }, [isAuthenticated, getKycStatus]);

  useEffect(() => {
    if (isAuthenticated) {
      loadKycData();
    } else if (!isLoadingSession) {
      // If session loaded and not authenticated, stop loading KYC, redirect or show message.
      // router.push('/auth/login'); // Consider redirecting if KYC page requires auth strictly
      setIsLoadingKyc(false);
      setKycData(null); // Clear any stale KYC data
    }
  }, [isAuthenticated, isLoadingSession, loadKycData, router]);


  if (isLoadingSession || isLoadingKyc) {
    return (
      <div className="container mx-auto py-16 flex flex-col items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
        <p className="text-gray-500">در حال بارگذاری...</p>
      </div>
    );
  }
  
  // This redirect should ideally happen higher up or via middleware if page is fully protected
  // if (!isAuthenticated) {
  //   router.push('/auth/login');
  //   return null;
  // }
  
  const currentStatusKey = kycData?.status || 'NOT_SUBMITTED';
  const displayInfo = statusComponents[currentStatusKey] || statusComponents['DEFAULT'];

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-2xl font-bold mb-2">احراز هویت</h1>
      <p className="text-gray-500 mb-8">
        { !isAuthenticated ? "برای مشاهده وضعیت احراز هویت، لطفا ابتدا وارد شوید." : "برای استفاده از تمامی امکانات سایت، لطفاً احراز هویت خود را تکمیل کنید."}
      </p>
      
      {isAuthenticated && kycData && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>وضعیت احراز هویت</CardTitle>
                <CardDescription>
                  در این قسمت می‌توانید وضعیت احراز هویت خود را مشاهده کنید.
                  {kycData?.level_name && ` (سطح: ${kycData.level_name})`}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col items-center justify-center py-8">
                  {displayInfo.icon}
                  <h2 className={`text-xl font-bold mt-4 ${displayInfo.color}`}>
                    {displayInfo.title}
                  </h2>
                  <p className="text-gray-500 mt-2 text-center max-w-md">
                    {displayInfo.description}
                  </p>
                  <div className="mt-4">
                    {displayInfo.badge}
                  </div>

                  {kycData.status === 'REJECTED' && kycData.rejection_reason && (
                    <div className="bg-red-50 border border-red-200 rounded-md p-4 mt-6 max-w-md">
                      <div className="flex">
                        <AlertCircle className="h-4 w-4 text-red-500 mt-0.5 mr-2" />
                        <div>
                          <h3 className="text-sm font-medium text-red-800">دلیل رد درخواست</h3>
                          <p className="text-sm text-red-700 mt-1">{kycData.rejection_reason}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {kycData?.last_updated && (
                    <p className="text-sm text-gray-400 mt-6">
                      آخرین بروزرسانی: {formatDate(kycData.last_updated, 'fa-IR', { dateStyle: 'medium', timeStyle: 'short' })}
                    </p>
                  )}
                </div>
              </CardContent>
              <CardFooter className="justify-center">
                <Button variant="default" onClick={() => router.push('/dashboard')}>
                  بازگشت به پنل کاربری
                </Button>
              </CardFooter>
            </Card>
          </div>
        
          <div className="lg:col-span-1">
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

  // File Input Component (simplified and internal for this page)
  interface FileInputFieldProps {
    id: string;
    label: string;
    icon: React.ReactNode;
    onFileChange: (file: File | null) => void;
    selectedFile: File | null;
    accept?: string;
    required?: boolean;
  }

  const FileInputField: React.FC<FileInputFieldProps> = ({ id, label, icon, onFileChange, selectedFile, accept, required }) => (
    <div className="space-y-2">
      <label htmlFor={id} className="text-sm font-medium flex items-center">
        {icon} <span className="mr-2">{label}{required && <span className="text-red-500">*</span>}</span>
      </label>
      <div className="flex items-center space-x-2 space-x-reverse">
        <input
          id={id}
          type="file"
          accept={accept || "image/jpeg, image/png, application/pdf"}
          onChange={(e) => onFileChange(e.target.files ? e.target.files[0] : null)}
          className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20"
        />
        {selectedFile && (
          <Button variant="ghost" size="sm" onClick={() => onFileChange(null)}>پاک کردن</Button>
        )}
      </div>
      {selectedFile && <p className="text-xs text-muted-foreground">فایل انتخاب شده: {selectedFile.name}</p>}
    </div>
  );

  // KYC Submission Form Component or Inline JSX
  const KycSubmissionForm = () => {
    const handleKycSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!idFrontFile || !selfieFile) {
        toast({ title: "خطا", description: "لطفاً تصویر روی کارت ملی و عکس سلفی را بارگذاری کنید.", variant: "destructive" });
        return;
      }
      // Optional: File size/type validation here with toasts

      setIsSubmittingKyc(true);
      setKycError(null);

      const formData = new FormData();
      formData.append('document_type_front', 'ID_CARD_FRONT');
      formData.append('id_front_file', idFrontFile);
      if (idBackFile) {
        formData.append('document_type_back', 'ID_CARD_BACK');
        formData.append('id_back_file', idBackFile);
      }
      formData.append('document_type_selfie', 'SELFIE_WITH_ID');
      formData.append('selfie_file', selfieFile);

      try {
        const result = await submitKycDocuments(formData);
        if (result?.success) {
          toast({ title: "موفق", description: result.message || "مدارک شما با موفقیت ارسال شد و در حال بررسی است." });
          loadKycData(); // Refresh KYC status
          setIdFrontFile(null);
          setIdBackFile(null);
          setSelfieFile(null);
        } else {
          throw new Error(result?.message || "ارسال مدارک با خطا مواجه شد.");
        }
      } catch (error: any) {
        console.error("KYC Submission error:", error);
        toast({ title: "خطا", description: error.message || "ارسال مدارک با خطا مواجه شد.", variant: "destructive" });
        setKycError(error.message || "ارسال مدارک با خطا مواجه شد.");
      } finally {
        setIsSubmittingKyc(false);
      }
    };

    return (
      <Card className="mt-8">
        <CardHeader>
          <CardTitle>ارسال مدارک هویتی</CardTitle>
          <CardDescription>
            برای تکمیل فرآیند احراز هویت، لطفاً مدارک زیر را بارگذاری کنید.
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleKycSubmit}>
          <CardContent className="space-y-6">
            <FileInputField
              id="idFrontFile"
              label="تصویر روی کارت ملی"
              icon={<FileUp className="h-5 w-5 text-primary" />}
              selectedFile={idFrontFile}
              onFileChange={setIdFrontFile}
              required
            />
            <FileInputField
              id="idBackFile"
              label="تصویر پشت کارت ملی (اختیاری)"
              icon={<FileUp className="h-5 w-5 text-primary" />}
              selectedFile={idBackFile}
              onFileChange={setIdBackFile}
            />
            <FileInputField
              id="selfieFile"
              label="عکس سلفی همراه با کارت ملی"
              icon={<UserCheck className="h-5 w-5 text-primary" />}
              selectedFile={selfieFile}
              onFileChange={setSelfieFile}
              required
            />
            <p className="text-xs text-muted-foreground">
              فرمت‌های مجاز: JPG, PNG, PDF. حداکثر حجم هر فایل: ۵ مگابایت.
            </p>
          </CardContent>
          <CardFooter className="flex-col items-start">
             {kycError && <p className="text-sm text-red-500 mb-4">{kycError}</p>}
            <Button type="submit" disabled={isSubmittingKyc || !idFrontFile || !selfieFile}>
              {isSubmittingKyc && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              ارسال مدارک
            </Button>
          </CardFooter>
        </form>
      </Card>
    );
  };

  // Main page render logic
  if (isLoadingSession) { // Initial check for session loading
    return (
      <div className="container mx-auto py-16 flex flex-col items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
        <p className="text-gray-500">در حال بارگذاری اطلاعات کاربر...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="container mx-auto py-16 text-center">
        <h1 className="text-xl font-semibold mb-4">لطفا وارد شوید</h1>
        <p className="text-muted-foreground mb-6">برای مشاهده و مدیریت وضعیت احراز هویت خود، ابتدا باید وارد حساب کاربری خود شوید.</p>
        <Button onClick={() => router.push('/login')}>ورود به حساب کاربری</Button>
      </div>
    );
  }

  if (isLoadingKyc && !kycData) { // Loading KYC data specifically
     return (
      <div className="container mx-auto py-16 flex flex-col items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
        <p className="text-gray-500">در حال بارگذاری وضعیت احراز هویت...</p>
      </div>
    );
  }

  const currentDisplayStatus = kycData?.status || 'NOT_SUBMITTED';
  const displayInfo = statusComponents[currentDisplayStatus] || statusComponents['DEFAULT'];

  return (
    <div className="container mx-auto py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">احراز هویت</h1>
        <Button variant="outline" onClick={() => router.push('/dashboard')}>بازگشت به داشبورد</Button>
      </div>
      <p className="text-gray-500 mb-8">
        وضعیت فعلی احراز هویت خود را مشاهده و در صورت نیاز مدارک خود را ارسال کنید.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <ShieldCheck className="mr-2 h-6 w-6 text-primary" />
                وضعیت فعلی احراز هویت
              </CardTitle>
              <CardDescription>
                {kycData?.level_name && `سطح فعلی: ${kycData.level_name} - `}
                آخرین بروزرسانی: {kycData?.last_updated ? formatDate(kycData.last_updated, 'fa-IR', { dateStyle: 'long', timeStyle: 'short' }) : 'نامشخص'}
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center py-8">
                {isLoadingKyc ?
                    <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" /> :
                    <>
                        {displayInfo.icon}
                        <h2 className={`text-xl font-bold mt-4 ${displayInfo.color}`}>
                        {displayInfo.title}
                        </h2>
                        <p className="text-gray-500 mt-2 text-center max-w-md mx-auto">
                        {displayInfo.description}
                        </p>
                        <div className="mt-4">
                        {displayInfo.badge}
                        </div>
                        {kycData?.status === 'REJECTED' && kycData.rejection_reason && (
                        <div className="bg-red-50 border border-red-200 rounded-md p-4 mt-6 max-w-md mx-auto text-right">
                            <div className="flex">
                            <AlertCircle className="h-4 w-4 text-red-500 mt-0.5 ml-2 flex-shrink-0" /> {/* Changed mr to ml for Farsi */}
                            <div>
                                <h3 className="text-sm font-medium text-red-800">دلیل رد درخواست:</h3>
                                <p className="text-sm text-red-700 mt-1">{kycData.rejection_reason}</p>
                            </div>
                            </div>
                        </div>
                        )}
                    </>
                }
            </CardContent>
          </Card>

          {(currentDisplayStatus === 'NOT_SUBMITTED' || currentDisplayStatus === 'REJECTED' || currentDisplayStatus === 'INIT') && !isLoadingKyc && (
            <KycSubmissionForm />
          )}

          {kycError && !isSubmittingKyc && ( // Display general KYC error if not submitting
            <Card className="mt-8 border-red-500">
              <CardHeader>
                <CardTitle className="text-red-600">خطا در بارگذاری اطلاعات KYC</CardTitle>
              </CardHeader>
              <CardContent>
                <p>{kycError}</p>
                <Button onClick={loadKycData} className="mt-4">تلاش مجدد</Button>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="md:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle>راهنمای احراز هویت</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
              <div>
                <h3 className="font-semibold mb-2">چرا احراز هویت ضروری است؟</h3>
                <p className="text-gray-600 text-sm">
                  احراز هویت برای جلوگیری از کلاهبرداری، پولشویی و تضمین امنیت تراکنش‌های مالی ضروری است. همچنین برای دسترسی به تمامی امکانات پلتفرم ملی‌گلد الزامی می‌باشد.
                </p>
              </div>

              <div className="border-t pt-4">
                <h3 className="font-semibold mb-2">نکات مهم برای ارسال مدارک:</h3>
                <ul className="text-gray-600 text-sm space-y-2">
                  <li className="flex items-start">
                    <CheckCircle className="h-4 w-4 text-green-500 mt-1 ml-2 flex-shrink-0" /> {/* Changed mr to ml for Farsi */}
                    <span>تصاویر باید واضح، خوانا و بدون بازتاب نور باشند.</span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircle className="h-4 w-4 text-green-500 mt-1 ml-2 flex-shrink-0" />
                    <span>تمام اطلاعات مدرک (مانند کارت ملی) باید کاملاً قابل مشاهده باشد.</span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircle className="h-4 w-4 text-green-500 mt-1 ml-2 flex-shrink-0" />
                    <span>در عکس سلفی، چهره شما و مدرک هویتی باید کاملاً واضح و در کنار یکدیگر باشند.</span>
                  </li>
                   <li className="flex items-start">
                    <CheckCircle className="h-4 w-4 text-green-500 mt-1 ml-2 flex-shrink-0" />
                    <span>فرمت‌های مجاز: JPG, PNG, PDF.</span>
                  </li>
                   <li className="flex items-start">
                    <CheckCircle className="h-4 w-4 text-green-500 mt-1 ml-2 flex-shrink-0" />
                    <span>حداکثر حجم هر فایل: ۵ مگابایت.</span>
                  </li>
                </ul>
              </div>

              <div className="border-t pt-4">
                <h3 className="font-semibold mb-2">مدت زمان بررسی</h3>
                <p className="text-gray-600 text-sm">
                  فرآیند بررسی مدارک و احراز هویت معمولاً بین ۱ تا ۲۴ ساعت کاری پس از ارسال مدارک زمان می‌برد. نتیجه از طریق اعلان در حساب کاربری به شما اطلاع داده خواهد شد.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}