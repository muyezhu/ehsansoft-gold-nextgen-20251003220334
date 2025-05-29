'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarIcon, Bell, X, Info } from 'lucide-react';
import { format } from 'date-fns-jalali';

import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/use-toast';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { CreatePriceAlertInput, usePriceAlerts } from '@/contexts/PriceAlertContext';

// Form schema using zod
const formSchema = z.object({
  asset: z.string().min(1, {
    message: 'لطفا دارایی را انتخاب کنید',
  }),
  targetPrice: z.coerce.number().positive({
    message: 'قیمت هدف باید عدد مثبت باشد',
  }),
  condition: z.enum(['ABOVE', 'BELOW', 'PERCENT_CHANGE_UP', 'PERCENT_CHANGE_DOWN'], {
    required_error: 'لطفا شرط هشدار را انتخاب کنید',
  }),
  percentThreshold: z.coerce.number().positive().optional(),
  notificationMethod: z.enum(['APP', 'EMAIL', 'SMS', 'PUSH']).default('APP'),
  isRepeating: z.boolean().default(false),
  cooldownMinutes: z.coerce.number().int().positive().default(1440),
  expiresAt: z.date().optional(),
});

type FormValues = z.infer<typeof formSchema>;

interface CreatePriceAlertFormProps {
  onSuccess?: () => void;
  currentPrice?: number;
  asset?: string;
}

export function CreatePriceAlertForm({ onSuccess, currentPrice = 0, asset = 'GOLD' }: CreatePriceAlertFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { createAlert, alerts } = usePriceAlerts();
  const activeAlertCount = alerts.filter(a => a.status === 'ACTIVE').length;
  
  // Initialize form with default values
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      asset,
      targetPrice: currentPrice > 0 ? currentPrice : undefined,
      condition: 'ABOVE',
      notificationMethod: 'APP',
      isRepeating: false,
      cooldownMinutes: 1440, // 24 hours
    },
  });
  
  const watchCondition = form.watch('condition');
  const showPercentThreshold = 
    watchCondition === 'PERCENT_CHANGE_UP' || 
    watchCondition === 'PERCENT_CHANGE_DOWN';
  
  const onSubmit = async (data: FormValues) => {
    setIsSubmitting(true);
    try {
      // Convert the form data to the API input format
      const input: CreatePriceAlertInput = {
        ...data,
        expiresAt: data.expiresAt ? data.expiresAt.toISOString() : undefined,
      };
      
      const result = await createAlert(input);
      
      if (result) {
        toast({
          title: 'هشدار قیمت ایجاد شد',
          description: 'هشدار قیمت با موفقیت ایجاد شد',
        });
        
        // Reset form
        form.reset({
          asset,
          targetPrice: currentPrice > 0 ? currentPrice : undefined,
          condition: 'ABOVE',
          notificationMethod: 'APP',
          isRepeating: false,
          cooldownMinutes: 1440,
        });
        
        if (onSuccess) {
          onSuccess();
        }
      }
    } catch (error: unknown) {
      console.error('Error creating price alert:', error);
      toast({
        title: 'خطا',
        description: 'خطا در ایجاد هشدار قیمت',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  // Get condition display text
  const getConditionText = (condition: string) => {
    switch (condition) {
      case 'ABOVE':
        return 'بالاتر از';
      case 'BELOW':
        return 'پایین‌تر از';
      case 'PERCENT_CHANGE_UP':
        return 'افزایش درصدی';
      case 'PERCENT_CHANGE_DOWN':
        return 'کاهش درصدی';
      default:
        return condition;
    }
  };
  
  // Get notification method display text
  const getNotificationMethodText = (method: string) => {
    switch (method) {
      case 'APP':
        return 'اعلان در برنامه';
      case 'EMAIL':
        return 'ایمیل';
      case 'SMS':
        return 'پیامک';
      case 'PUSH':
        return 'اعلان پوش';
      default:
        return method;
    }
  };
  
  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="text-xl">ایجاد هشدار قیمت</CardTitle>
        <CardDescription>
          در صورت تغییر قیمت طبق شرایط تعیین شده، به شما اطلاع داده خواهد شد.
        </CardDescription>
      </CardHeader>
      
      <CardContent>
        {activeAlertCount >= 10 && (
          <Alert className="mb-4 bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-900/20 dark:border-amber-800 dark:text-amber-200">
            <Info className="h-4 w-4" />
            <AlertTitle>محدودیت هشدارها</AlertTitle>
            <AlertDescription>
              شما حداکثر ۱۰ هشدار فعال می‌توانید داشته باشید. لطفا ابتدا هشدارهای قبلی را حذف کنید.
            </AlertDescription>
          </Alert>
        )}
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="asset"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>دارایی</FormLabel>
                  <Select
                    disabled={true}
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="انتخاب دارایی" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="GOLD">طلا (گرم)</SelectItem>
                      <SelectItem value="XAU">طلای جهانی (اونس)</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    در حال حاضر فقط هشدار برای طلا فعال است.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="condition"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>شرط هشدار</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="انتخاب شرط" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="ABOVE">{getConditionText('ABOVE')}</SelectItem>
                      <SelectItem value="BELOW">{getConditionText('BELOW')}</SelectItem>
                      <SelectItem value="PERCENT_CHANGE_UP">{getConditionText('PERCENT_CHANGE_UP')}</SelectItem>
                      <SelectItem value="PERCENT_CHANGE_DOWN">{getConditionText('PERCENT_CHANGE_DOWN')}</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    {field.value === 'ABOVE' && 'زمانی که قیمت از مقدار تعیین شده بالاتر رود'}
                    {field.value === 'BELOW' && 'زمانی که قیمت از مقدار تعیین شده پایین‌تر رود'}
                    {field.value === 'PERCENT_CHANGE_UP' && 'زمانی که قیمت به اندازه درصد تعیین شده افزایش یابد'}
                    {field.value === 'PERCENT_CHANGE_DOWN' && 'زمانی که قیمت به اندازه درصد تعیین شده کاهش یابد'}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="targetPrice"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>قیمت هدف (تومان)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      placeholder="مثال: 3500000"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    قیمت فعلی: {currentPrice.toLocaleString('fa-IR')} تومان
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            {showPercentThreshold && (
              <FormField
                control={form.control}
                name="percentThreshold"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>درصد تغییر</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="مثال: 5"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      درصد تغییر قیمت برای فعال شدن هشدار
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            
            <FormField
              control={form.control}
              name="notificationMethod"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>روش اطلاع‌رسانی</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="انتخاب روش اطلاع‌رسانی" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="APP">{getNotificationMethodText('APP')}</SelectItem>
                      <SelectItem value="EMAIL">{getNotificationMethodText('EMAIL')}</SelectItem>
                      <SelectItem value="SMS">{getNotificationMethodText('SMS')}</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="isRepeating"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">تکرار هشدار</FormLabel>
                    <FormDescription>
                      در صورت فعال بودن، هشدار پس از اجرا غیرفعال نخواهد شد
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
            
            {form.watch('isRepeating') && (
              <FormField
                control={form.control}
                name="cooldownMinutes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>زمان انتظار بین هشدارها (دقیقه)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="1440"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      حداقل زمان بین دو هشدار متوالی (پیش‌فرض: ۲۴ ساعت)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            
            <FormField
              control={form.control}
              name="expiresAt"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>تاریخ انقضا</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant={'outline'}
                          className={`w-full justify-start text-right font-normal ${
                            !field.value && 'text-muted-foreground'
                          }`}
                        >
                          {field.value ? (
                            format(field.value, 'yyyy/MM/dd')
                          ) : (
                            <span>انتخاب تاریخ</span>
                          )}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={field.onChange}
                        disabled={(date) =>
                          date < new Date() || date > new Date(new Date().setFullYear(new Date().getFullYear() + 1))
                        }
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  <FormDescription>
                    تاریخ پایان اعتبار هشدار (اختیاری)
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </form>
        </Form>
      </CardContent>
      
      <CardFooter className="flex justify-between">
        <Button variant="outline" onClick={() => form.reset()}>
          <X className="mr-2 h-4 w-4" />
          پاک کردن فرم
        </Button>
        <Button 
          type="submit" 
          onClick={form.handleSubmit(onSubmit)} 
          disabled={isSubmitting || activeAlertCount >= 10}
        >
          <Bell className="mr-2 h-4 w-4" />
          ایجاد هشدار
        </Button>
      </CardFooter>
    </Card>
  );
} 