'use client';

import { useState, useRef, useEffect } from 'react';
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
import { Input } from '@/components/ui/input';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/multi-step-form';
import { toast } from '@/components/ui/use-toast';
import { Badge } from '@/components/ui/badge';
import { Loader2, Upload, CheckCircle, XCircle, AlertCircle, User, FileText, Camera } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { formatDate } from '@/lib/utils';
import { useAuth0 } from '@/hooks/useAuth0';
import { getUserKycStatus, uploadKycDocuments } from '@/lib/api/kyc';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

const kycFormSchema = z.object({
  documentType: z.enum(['ID_CARD', 'PASSPORT', 'DRIVER_LICENSE'], {
    required_error: 'لطفاً نوع مدرک را انتخاب کنید',
  }),
  documentFront: z.any()
    .refine((file) => file?.size <= MAX_FILE_SIZE, 'حجم فایل نباید بیشتر از 5 مگابایت باشد')
    .refine(
      (file) => ACCEPTED_IMAGE_TYPES.includes(file?.type),
      'فرمت فایل باید JPG، PNG یا WebP باشد'
    ),
  documentBack: z.any()
    .refine((file) => !file || file?.size <= MAX_FILE_SIZE, 'حجم فایل نباید بیشتر از 5 مگابایت باشد')
    .refine(
      (file) => !file || ACCEPTED_IMAGE_TYPES.includes(file?.type),
      'فرمت فایل باید JPG، PNG یا WebP باشد'
    )
    .optional(),
  selfie: z.any()
    .refine((file) => file?.size <= MAX_FILE_SIZE, 'حجم فایل نباید بیشتر از 5 مگابایت باشد')
    .refine(
      (file) => ACCEPTED_IMAGE_TYPES.includes(file?.type),
      'فرمت فایل باید JPG، PNG یا WebP باشد'
    ),
});

type KycFormValues = z.infer<typeof kycFormSchema>;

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
  const { user, isAuthenticated, isLoading: authLoading } = useAuth0();
  const [status, setStatus] = useState<'NOT_SUBMITTED' | 'PENDING' | 'VERIFIED' | 'REJECTED'>('NOT_SUBMITTED');
  const [rejectionReason, setRejectionReason] = useState<string | undefined>(undefined);
  const [lastUpdated, setLastUpdated] = useState<string | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [documentFrontPreview, setDocumentFrontPreview] = useState<string | null>(null);
  const [documentBackPreview, setDocumentBackPreview] = useState<string | null>(null);
  const [selfiePreview, setSelfiePreview] = useState<string | null>(null);
  
  const form = useForm<KycFormValues>({
    resolver: zodResolver(kycFormSchema),
    defaultValues: {
      documentType: 'ID_CARD',
      documentFront: undefined,
      documentBack: undefined,
      selfie: undefined,
    },
  });
  
  const documentFrontRef = useRef<HTMLInputElement>(null);
  const documentBackRef = useRef<HTMLInputElement>(null);
  const selfieRef = useRef<HTMLInputElement>(null);
  
  // Fetch KYC status
  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      fetchKycStatus();
    }
  }, [authLoading, isAuthenticated]);
  
  // Watch for file changes
  const watchDocumentFront = form.watch('documentFront');
  const watchDocumentBack = form.watch('documentBack');
  const watchSelfie = form.watch('selfie');
  
  useEffect(() => {
    if (watchDocumentFront instanceof File) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setDocumentFrontPreview(reader.result as string);
      };
      reader.readAsDataURL(watchDocumentFront);
    } else {
      setDocumentFrontPreview(null);
    }
  }, [watchDocumentFront]);
  
  useEffect(() => {
    if (watchDocumentBack instanceof File) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setDocumentBackPreview(reader.result as string);
      };
      reader.readAsDataURL(watchDocumentBack);
    } else {
      setDocumentBackPreview(null);
    }
  }, [watchDocumentBack]);
  
  useEffect(() => {
    if (watchSelfie instanceof File) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelfiePreview(reader.result as string);
      };
      reader.readAsDataURL(watchSelfie);
    } else {
      setSelfiePreview(null);
    }
  }, [watchSelfie]);
  
  const fetchKycStatus = async () => {
    setIsLoading(true);
    try {
      const response = await getUserKycStatus();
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
  
  const onSubmit = async (data: KycFormValues) => {
    if (!isAuthenticated) {
      toast({
        title: 'خطا',
        description: 'لطفا ابتدا وارد سایت شوید.',
        variant: 'destructive',
      });
      return;
    }
    
    setIsSubmitting(true);
    try {
      await uploadKycDocuments(
        data.documentType,
        data.documentFront,
        data.documentBack,
        data.selfie
      );
      
      // Update status locally
      setStatus('PENDING');
      setLastUpdated(new Date().toISOString());
      setRejectionReason(undefined);
      
      toast({
        title: 'موفقیت‌آمیز',
        description: 'اطلاعات هویتی شما با موفقیت ارسال شد و در انتظار بررسی است.',
        variant: 'default',
      });
      
      // Reset form
      form.reset();
      setDocumentFrontPreview(null);
      setDocumentBackPreview(null);
      setSelfiePreview(null);
      
    } catch (error) {
      console.error('Failed to upload KYC documents:', error);
      toast({
        title: 'خطا',
        description: 'آپلود اطلاعات هویتی با خطا مواجه شد.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const triggerFileInput = (ref: React.RefObject<HTMLInputElement>) => {
    if (ref.current) {
      ref.current.click();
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
    router.push('/account/login');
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
          <Tabs defaultValue="status">
            <TabsList className="grid w-full grid-cols-2 mb-8">
              <TabsTrigger value="status">وضعیت احراز هویت</TabsTrigger>
              <TabsTrigger value="submit" disabled={status === 'VERIFIED' || status === 'PENDING'}>
                ارسال مدارک
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="status">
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
                      <Alert className="bg-red-50 border-red-200 mt-6 max-w-md">
                        <AlertCircle className="h-4 w-4 text-red-500" />
                        <AlertTitle>دلیل رد درخواست</AlertTitle>
                        <AlertDescription className="text-red-800 mt-1">
                          {rejectionReason}
                        </AlertDescription>
                      </Alert>
                    )}
                    
                    {lastUpdated && (
                      <p className="text-sm text-gray-400 mt-6">
                        آخرین بروزرسانی: {formatDate(lastUpdated)}
                      </p>
                    )}
                  </div>
                </CardContent>
                <CardFooter className="justify-center">
                  {(status === 'NOT_SUBMITTED' || status === 'REJECTED') && (
                    <Button variant="default" onClick={() => document.querySelector('[data-value="submit"]')?.click()}>
                      ارسال مدارک هویتی
                    </Button>
                  )}
                  
                  {status === 'PENDING' && (
                    <Button variant="outline" onClick={fetchKycStatus}>
                      بررسی مجدد وضعیت
                    </Button>
                  )}
                </CardFooter>
              </Card>
            </TabsContent>
            
            <TabsContent value="submit">
              <Card>
                <CardHeader>
                  <CardTitle>ارسال مدارک هویتی</CardTitle>
                  <CardDescription>
                    لطفاً مدارک هویتی خود را برای احراز هویت آپلود کنید.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                      <FormField
                        control={form.control}
                        name="documentType"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>نوع مدرک</FormLabel>
                            <Select
                              onValueChange={field.onChange}
                              defaultValue={field.value}
                              disabled={isSubmitting}
                            >
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="انتخاب نوع مدرک" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="ID_CARD">کارت ملی</SelectItem>
                                <SelectItem value="PASSPORT">پاسپورت</SelectItem>
                                <SelectItem value="DRIVER_LICENSE">گواهینامه رانندگی</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormDescription>
                              لطفاً یکی از مدارک هویتی بالا را انتخاب کنید.
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormField
                          control={form.control}
                          name="documentFront"
                          render={({ field: { value, onChange, ...field } }) => (
                            <FormItem>
                              <FormLabel>تصویر روی مدرک *</FormLabel>
                              <FormControl>
                                <div className="relative">
                                  <Input
                                    {...field}
                                    type="file"
                                    ref={documentFrontRef}
                                    onChange={(e) => {
                                      if (e.target.files?.[0]) {
                                        onChange(e.target.files[0]);
                                      }
                                    }}
                                    disabled={isSubmitting}
                                    className="hidden"
                                    accept={ACCEPTED_IMAGE_TYPES.join(',')}
                                  />
                                  <div 
                                    className={`border-2 border-dashed rounded-md p-4 text-center cursor-pointer transition-colors ${
                                      documentFrontPreview ? 'border-primary' : 'border-gray-300 hover:border-primary'
                                    }`}
                                    onClick={() => triggerFileInput(documentFrontRef)}
                                  >
                                    {documentFrontPreview ? (
                                      <div className="relative w-full aspect-[3/2] mb-2">
                                        <img 
                                          src={documentFrontPreview} 
                                          alt="Preview"
                                          className="w-full h-full object-contain rounded-md"
                                        />
                                      </div>
                                    ) : (
                                      <div className="py-4">
                                        <Upload className="h-8 w-8 mx-auto text-gray-400 mb-2" />
                                        <p className="text-gray-500">افزودن تصویر روی مدرک</p>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </FormControl>
                              <FormDescription>
                                تصویر باید واضح و خوانا باشد (حداکثر 5 مگابایت).
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={form.control}
                          name="documentBack"
                          render={({ field: { value, onChange, ...field } }) => (
                            <FormItem>
                              <FormLabel>
                                تصویر پشت مدرک {form.getValues('documentType') === 'PASSPORT' && '(اختیاری)'}
                              </FormLabel>
                              <FormControl>
                                <div className="relative">
                                  <Input
                                    {...field}
                                    type="file"
                                    ref={documentBackRef}
                                    onChange={(e) => {
                                      if (e.target.files?.[0]) {
                                        onChange(e.target.files[0]);
                                      }
                                    }}
                                    disabled={isSubmitting}
                                    className="hidden"
                                    accept={ACCEPTED_IMAGE_TYPES.join(',')}
                                  />
                                  <div 
                                    className={`border-2 border-dashed rounded-md p-4 text-center cursor-pointer transition-colors ${
                                      documentBackPreview ? 'border-primary' : 'border-gray-300 hover:border-primary'
                                    }`}
                                    onClick={() => triggerFileInput(documentBackRef)}
                                  >
                                    {documentBackPreview ? (
                                      <div className="relative w-full aspect-[3/2] mb-2">
                                        <img 
                                          src={documentBackPreview} 
                                          alt="Preview"
                                          className="w-full h-full object-contain rounded-md"
                                        />
                                      </div>
                                    ) : (
                                      <div className="py-4">
                                        <Upload className="h-8 w-8 mx-auto text-gray-400 mb-2" />
                                        <p className="text-gray-500">افزودن تصویر پشت مدرک</p>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </FormControl>
                              <FormDescription>
                                {form.getValues('documentType') === 'PASSPORT' 
                                  ? 'برای پاسپورت، این فیلد اختیاری است.' 
                                  : 'تصویر باید واضح و خوانا باشد (حداکثر 5 مگابایت).'}
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      
                      <FormField
                        control={form.control}
                        name="selfie"
                        render={({ field: { value, onChange, ...field } }) => (
                          <FormItem>
                            <FormLabel>تصویر سلفی با مدرک *</FormLabel>
                            <FormControl>
                              <div className="relative">
                                <Input
                                  {...field}
                                  type="file"
                                  ref={selfieRef}
                                  onChange={(e) => {
                                    if (e.target.files?.[0]) {
                                      onChange(e.target.files[0]);
                                    }
                                  }}
                                  disabled={isSubmitting}
                                  className="hidden"
                                  accept={ACCEPTED_IMAGE_TYPES.join(',')}
                                />
                                <div 
                                  className={`border-2 border-dashed rounded-md p-4 text-center cursor-pointer transition-colors ${
                                    selfiePreview ? 'border-primary' : 'border-gray-300 hover:border-primary'
                                  }`}
                                  onClick={() => triggerFileInput(selfieRef)}
                                >
                                  {selfiePreview ? (
                                    <div className="relative w-full aspect-[3/2] mb-2">
                                      <img 
                                        src={selfiePreview} 
                                        alt="Preview"
                                        className="w-full h-full object-contain rounded-md"
                                      />
                                    </div>
                                  ) : (
                                    <div className="py-4">
                                      <Camera className="h-8 w-8 mx-auto text-gray-400 mb-2" />
                                      <p className="text-gray-500">افزودن تصویر سلفی با مدرک</p>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </FormControl>
                            <FormDescription>
                              یک عکس سلفی از خودتان در حالی که مدرک انتخاب شده را در دست دارید آپلود کنید.
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <Button type="submit" className="w-full" disabled={isSubmitting}>
                        {isSubmitting ? (
                          <>
                            <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                            در حال ارسال...
                          </>
                        ) : (
                          'ارسال مدارک'
                        )}
                      </Button>
                    </form>
                  </Form>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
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
              
              <Separator />
              
              <div>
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
              
              <Separator />
              
              <div>
                <h3 className="font-semibold mb-2">نمونه عکس سلفی با مدرک</h3>
                <div className="border rounded-md p-2">
                  <img 
                    src="/images/kyc-selfie-example.jpg" 
                    alt="نمونه عکس سلفی با مدرک"
                    className="w-full h-auto rounded-md"
                  />
                  <p className="text-xs text-gray-500 mt-2 text-center">
                    نمونه‌ای از یک سلفی مناسب با مدرک شناسایی
                  </p>
                </div>
              </div>
              
              <Separator />
              
              <div>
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