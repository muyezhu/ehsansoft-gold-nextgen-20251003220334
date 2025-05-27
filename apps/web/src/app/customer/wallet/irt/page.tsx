'use client';

import { Card } from '@/packages/ui/src/card';
import { Heading } from '@/packages/ui/src/heading';
import { Input } from '@/packages/ui/src/input';
import { Button } from '@/packages/ui/src/button';
import { useState } from 'react';
import { useToast } from '@/components/ui/use-toast';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { 
  Form, 
  FormControl, 
  FormField, 
  FormItem, 
  FormLabel, 
  FormMessage 
} from '@/components/ui/form';

// Define form schema with Zod
const walletFormSchema = z.object({
  amount: z.string()
    .min(1, { message: "مبلغ الزامی است" })
    .refine((val) => !isNaN(parseFloat(val)), { message: "مبلغ باید عدد باشد" })
    .refine((val) => parseFloat(val) > 0, { message: "مبلغ باید بزرگتر از صفر باشد" }),
  description: z.string().optional(),
});

type WalletFormValues = z.infer<typeof walletFormSchema>;

export default function CustomerWalletIrt() {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Initialize form with react-hook-form and zod validation
  const form = useForm<WalletFormValues>({
    resolver: zodResolver(walletFormSchema),
    defaultValues: {
      amount: '',
      description: '',
    },
  });

  const onSubmit = async (values: WalletFormValues) => {
    setIsSubmitting(true);
    
    try {
      // In a real implementation, this would call an API
      console.log('Submitting wallet form:', values);
      
      // Simulate API call with a timeout
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Show success toast
      toast({
        title: "تراکنش موفق",
        description: `مبلغ ${values.amount} تومان با موفقیت به کیف پول شما اضافه شد`,
      });
      
      // Reset the form
      form.reset();
    } catch (error) {
      console.error('Error submitting form:', error);
      toast({
        title: "خطا در تراکنش",
        description: "متأسفانه در پردازش درخواست شما خطایی رخ داد. لطفاً مجدداً تلاش کنید.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="max-w-4xl mx-auto my-8 p-8">
      <Heading size="lg" className="mb-6">کیف پول تومانی</Heading>
      <div className="mb-6 p-4 bg-amber-50 rounded-lg border border-amber-200">
        <p className="font-medium text-amber-800">موجودی فعلی: 2,500,000 تومان</p>
      </div>
      
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <FormField
            control={form.control}
            name="amount"
            render={({ field }) => (
              <FormItem>
                <FormLabel>مبلغ (تومان)</FormLabel>
                <FormControl>
                  <Input 
                    placeholder="مبلغ را وارد کنید" 
                    {...field} 
                    type="number"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>توضیحات (اختیاری)</FormLabel>
                <FormControl>
                  <Input 
                    placeholder="توضیحات تراکنش" 
                    {...field} 
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <div className="flex space-x-4 space-x-reverse">
            <Button 
              type="submit" 
              variant="gold" 
              className="min-w-24"
              disabled={isSubmitting}
            >
              {isSubmitting ? "در حال پردازش..." : "افزایش موجودی"}
            </Button>
            
            <Button 
              type="button" 
              variant="outline" 
              className="min-w-24"
              onClick={() => form.reset()}
              disabled={isSubmitting}
            >
              انصراف
            </Button>
          </div>
        </form>
      </Form>
      
      <div className="mt-8 border-t pt-6">
        <Heading size="sm" className="mb-4">تراکنش های اخیر</Heading>
        <div className="space-y-3">
          <div className="p-3 border rounded-lg flex justify-between items-center">
            <div>
              <p className="font-medium">واریز به کیف پول</p>
              <p className="text-sm text-gray-500">1402/12/15</p>
            </div>
            <p className="text-green-600 font-medium">+ 1,000,000 تومان</p>
          </div>
          <div className="p-3 border rounded-lg flex justify-between items-center">
            <div>
              <p className="font-medium">برداشت از کیف پول</p>
              <p className="text-sm text-gray-500">1402/12/10</p>
            </div>
            <p className="text-red-600 font-medium">- 500,000 تومان</p>
          </div>
        </div>
      </div>
    </Card>
  );
}
