'use client';

import React, { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { 
  MultiStepFormProvider, 
  MultiStepForm, 
  ProgressIndicator, 
  StepContent, 
  FormNavigation,
  Step
} from '@/components/ui/multi-step-form';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { 
  Form, 
  FormControl, 
  FormDescription, 
  FormField, 
  FormItem, 
  FormLabel, 
  FormMessage 
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AlertCircle, Check, CircleDollarSign, Coins } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { toast } from '@/components/ui/use-toast';

// Validation schemas for each step
const tradeTypeSchema = z.object({
  tradeType: z.enum(['buy', 'sell']),
});

const amountSchema = z.object({
  amount: z.coerce.number()
    .positive({ message: 'Amount must be greater than 0' })
    .min(0.01, { message: 'Minimum amount is 0.01' })
    .max(1000, { message: 'Maximum amount is 1000' }),
  amountType: z.enum(['weight', 'currency']),
});

const paymentSchema = z.object({
  paymentMethod: z.enum(['wallet', 'card', 'bank']),
});

const reviewSchema = z.object({
  termsAccepted: z.boolean().refine(val => val === true, {
    message: 'You must accept the terms and conditions',
  }),
});

// Combined schema for the entire form
const tradeFormSchema = z.object({
  tradeType: tradeTypeSchema.shape.tradeType,
  amount: amountSchema.shape.amount,
  amountType: amountSchema.shape.amountType,
  paymentMethod: paymentSchema.shape.paymentMethod,
  termsAccepted: reviewSchema.shape.termsAccepted,
});

type TradeFormValues = z.infer<typeof tradeFormSchema>;

// Steps definition
const TRADE_STEPS: Step[] = [
  {
    id: 'trade-type',
    title: 'Trade Type',
    description: 'Choose buy or sell',
  },
  {
    id: 'amount',
    title: 'Amount',
    description: 'Enter trade amount',
  },
  {
    id: 'payment',
    title: 'Payment',
    description: 'Select payment method',
  },
  {
    id: 'review',
    title: 'Review',
    description: 'Confirm trade details',
  },
  {
    id: 'confirmation',
    title: 'Confirmation',
    description: 'Trade completed',
  },
];

export function TradeFlow() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentRate, setCurrentRate] = useState(2240.50); // Mock gold rate
  
  // Initialize form with default values
  const form = useForm<TradeFormValues>({
    resolver: zodResolver(tradeFormSchema),
    defaultValues: {
      tradeType: 'buy',
      amount: undefined,
      amountType: 'weight',
      paymentMethod: 'wallet',
      termsAccepted: false,
    },
  });
  
  // Form submission handler
  const onSubmit = async (data: TradeFormValues) => {
    setIsSubmitting(true);
    
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      console.log('Form submitted:', data);
      
      toast({
        title: 'Trade Submitted',
        description: `Your ${data.tradeType} order has been successfully submitted.`,
      });
      
      // Move to confirmation step
      // This would be handled by the form navigation component
    } catch (error) {
      console.error('Error submitting trade:', error);
      toast({
        title: 'Error',
        description: 'There was an error processing your trade. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  // Calculate derived values
  const calculateTotal = () => {
    const amount = form.watch('amount') || 0;
    const amountType = form.watch('amountType');
    const tradeType = form.watch('tradeType');
    
    if (amountType === 'weight') {
      // Convert gold weight to currency
      return {
        goldAmount: amount,
        currencyAmount: amount * currentRate,
      };
    } else {
      // Convert currency to gold weight
      return {
        goldAmount: amount / currentRate,
        currencyAmount: amount,
      };
    }
  };
  
  const { goldAmount, currencyAmount } = calculateTotal();
  
  return (
    <MultiStepFormProvider steps={TRADE_STEPS} initialStep={0}>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <MultiStepForm
            title="Gold Trading"
            description="Complete the steps to execute your trade"
            className="max-w-2xl mx-auto"
          >
            <div className="mb-8">
              <ProgressIndicator showStepNumbers className="w-full justify-center" />
            </div>
            
            {/* Step 1: Trade Type */}
            <StepContent stepId="trade-type">
              <div className="space-y-6">
                <h2 className="text-2xl font-bold">Choose Trade Type</h2>
                <FormField
                  control={form.control}
                  name="tradeType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Would you like to buy or sell gold?</FormLabel>
                      <div className="flex gap-4 pt-2">
                        <Button
                          type="button"
                          variant={field.value === 'buy' ? 'default' : 'outline'}
                          className="flex-1 h-24 flex flex-col items-center justify-center gap-2"
                          onClick={() => field.onChange('buy')}
                        >
                          <Coins className="h-6 w-6" />
                          <span>Buy Gold</span>
                        </Button>
                        <Button
                          type="button"
                          variant={field.value === 'sell' ? 'default' : 'outline'}
                          className="flex-1 h-24 flex flex-col items-center justify-center gap-2"
                          onClick={() => field.onChange('sell')}
                        >
                          <CircleDollarSign className="h-6 w-6" />
                          <span>Sell Gold</span>
                        </Button>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </StepContent>
            
            {/* Step 2: Amount */}
            <StepContent stepId="amount">
              <div className="space-y-6">
                <h2 className="text-2xl font-bold">
                  {form.watch('tradeType') === 'buy' ? 'Buy Amount' : 'Sell Amount'}
                </h2>
                
                <div className="flex items-center justify-between">
                  <div className="text-sm text-muted-foreground">Current Rate:</div>
                  <div className="font-medium">${currentRate.toFixed(2)} / g</div>
                </div>
                
                <Tabs defaultValue="weight" onValueChange={(value) => form.setValue('amountType', value as 'weight' | 'currency')}>
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="weight">By Weight (g)</TabsTrigger>
                    <TabsTrigger value="currency">By Currency ($)</TabsTrigger>
                  </TabsList>
                  <TabsContent value="weight" className="pt-4">
                    <FormField
                      control={form.control}
                      name="amount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Gold Weight (grams)</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Enter amount in grams"
                              type="number"
                              step="0.01"
                              {...field}
                              onChange={(e) => {
                                field.onChange(e.target.valueAsNumber);
                                form.setValue('amountType', 'weight');
                              }}
                            />
                          </FormControl>
                          <FormDescription>
                            Equivalent: ${(field.value * currentRate || 0).toFixed(2)}
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </TabsContent>
                  <TabsContent value="currency" className="pt-4">
                    <FormField
                      control={form.control}
                      name="amount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Currency Amount ($)</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Enter amount in USD"
                              type="number"
                              step="0.01"
                              {...field}
                              onChange={(e) => {
                                field.onChange(e.target.valueAsNumber);
                                form.setValue('amountType', 'currency');
                              }}
                            />
                          </FormControl>
                          <FormDescription>
                            Equivalent: {((field.value || 0) / currentRate).toFixed(4)} grams
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </TabsContent>
                </Tabs>
              </div>
            </StepContent>
            
            {/* Step 3: Payment Method */}
            <StepContent stepId="payment">
              <div className="space-y-6">
                <h2 className="text-2xl font-bold">Payment Method</h2>
                
                <FormField
                  control={form.control}
                  name="paymentMethod"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Select your preferred payment method</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select payment method" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="wallet">Wallet Balance</SelectItem>
                          <SelectItem value="card">Credit/Debit Card</SelectItem>
                          <SelectItem value="bank">Bank Transfer</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                {form.watch('paymentMethod') === 'wallet' && (
                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Available Balance</AlertTitle>
                    <AlertDescription>
                      Your current wallet balance: $25,300.50
                    </AlertDescription>
                  </Alert>
                )}
              </div>
            </StepContent>
            
            {/* Step 4: Review */}
            <StepContent stepId="review">
              <div className="space-y-6">
                <h2 className="text-2xl font-bold">Review Your Order</h2>
                
                <div className="space-y-4 rounded-lg border p-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-sm text-muted-foreground">Transaction Type:</div>
                    <div className="font-medium capitalize">{form.watch('tradeType')} Gold</div>
                    
                    <div className="text-sm text-muted-foreground">Gold Amount:</div>
                    <div className="font-medium">{goldAmount.toFixed(4)} grams</div>
                    
                    <div className="text-sm text-muted-foreground">Currency Amount:</div>
                    <div className="font-medium">${currencyAmount.toFixed(2)}</div>
                    
                    <div className="text-sm text-muted-foreground">Rate:</div>
                    <div className="font-medium">${currentRate.toFixed(2)} / gram</div>
                    
                    <div className="text-sm text-muted-foreground">Payment Method:</div>
                    <div className="font-medium capitalize">{form.watch('paymentMethod')}</div>
                  </div>
                  
                  <div className="pt-2 border-t">
                    <div className="flex justify-between">
                      <div className="text-sm font-medium">Total:</div>
                      <div className="font-bold text-lg">${currencyAmount.toFixed(2)}</div>
                    </div>
                  </div>
                </div>
                
                <FormField
                  control={form.control}
                  name="termsAccepted"
                  render={({ field }) => (
                    <FormItem className="flex items-start space-x-2 space-y-0">
                      <FormControl>
                        <input
                          type="checkbox"
                          className="mt-1"
                          checked={field.value}
                          onChange={field.onChange}
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>I accept the terms and conditions</FormLabel>
                        <FormDescription>
                          By proceeding, you agree to our trading terms and confirm this transaction.
                        </FormDescription>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </StepContent>
            
            {/* Step 5: Confirmation */}
            <StepContent stepId="confirmation">
              <div className="text-center space-y-6 py-8">
                <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-green-100 mb-4">
                  <Check className="h-8 w-8 text-green-600" />
                </div>
                
                <h2 className="text-2xl font-bold">Trade Confirmed!</h2>
                
                <p className="text-muted-foreground max-w-md mx-auto">
                  Your {form.watch('tradeType')} order for {goldAmount.toFixed(4)} grams of gold has been successfully processed.
                </p>
                
                <div className="border rounded-lg p-4 max-w-xs mx-auto">
                  <div className="text-sm text-muted-foreground">Transaction ID:</div>
                  <div className="font-medium">TRX-{Math.random().toString(36).substring(2, 10).toUpperCase()}</div>
                </div>
                
                <div className="pt-6">
                  <Button type="button" onClick={() => window.location.reload()}>
                    Start New Trade
                  </Button>
                </div>
              </div>
            </StepContent>
            
            <FormNavigation 
              isSubmitting={isSubmitting}
              isNextDisabled={
                (form.formState.errors && Object.keys(form.formState.errors).length > 0) || 
                (form.watch('amount') === undefined || form.watch('amount') <= 0)
              }
              submitText={form.watch('tradeType') === 'buy' ? 'Buy Gold' : 'Sell Gold'}
            />
          </MultiStepForm>
        </form>
      </Form>
    </MultiStepFormProvider>
  );
} 