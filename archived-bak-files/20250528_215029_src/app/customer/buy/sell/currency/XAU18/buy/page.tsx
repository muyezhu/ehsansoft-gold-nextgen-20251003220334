'use client';

import { Card } from '@/packages/ui/src/card';
import { Heading } from '@/packages/ui/src/heading';
import { Input } from '@/packages/ui/src/input';
import { Button } from '@/packages/ui/src/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/packages/ui/src/tabs';
import { useToast } from '@/components/ui/use-toast';
import { useState, useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Loader2 } from 'lucide-react';

// Create schema for form validation
const orderFormSchema = z.object({
  amount: z.string()
    .min(1, { message: "Amount is required" })
    .refine((val) => !isNaN(parseFloat(val)), { message: "Amount must be a number" })
    .refine((val) => parseFloat(val) > 0, { message: "Amount must be greater than 0" }),
  price: z.string()
    .min(1, { message: "Price is required" })
    .refine((val) => !isNaN(parseFloat(val)), { message: "Price must be a number" })
    .refine((val) => parseFloat(val) > 0, { message: "Price must be greater than 0" }),
  total: z.string()
    .min(1, { message: "Total is required" })
    .refine((val) => !isNaN(parseFloat(val)), { message: "Total must be a number" })
    .refine((val) => parseFloat(val) > 0, { message: "Total must be greater than 0" }),
});

type OrderFormValues = z.infer<typeof orderFormSchema>;

// Mock market data
const marketData = {
  currentPrice: 1987.34,
  dayChange: 1.23,
  dayVolume: 234.5,
  bestBid: 1986.12,
  bestAsk: 1988.45,
  spread: 2.33,
  spreadPercent: 0.12
};

export default function CustomerBuySellCurrencyXAU18Buy() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('buy');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [priceUpdates, setPriceUpdates] = useState([]);
  
  // Initialize forms for buy and sell
  const buyForm = useForm<OrderFormValues>({
    resolver: zodResolver(orderFormSchema),
    defaultValues: {
      amount: '',
      price: marketData.currentPrice.toString(),
      total: '',
    },
  });
  
  const sellForm = useForm<OrderFormValues>({
    resolver: zodResolver(orderFormSchema),
    defaultValues: {
      amount: '',
      price: marketData.currentPrice.toString(),
      total: '',
    },
  });
  
  // Get the active form based on tab
  const activeForm = activeTab === 'buy' ? buyForm : sellForm;
  
  // Function to calculate total when amount or price changes
  const calculateTotal = (amount: string, price: string) => {
    const amountValue = parseFloat(amount) || 0;
    const priceValue = parseFloat(price) || 0;
    return (amountValue * priceValue).toFixed(2);
  };
  
  // Watch for changes in amount and price to update total
  useEffect(() => {
    const { amount, price } = buyForm.watch();
    if (amount && price) {
      const total = calculateTotal(amount, price);
      buyForm.setValue('total', total);
    }
  }, [buyForm.watch('amount'), buyForm.watch('price')]);
  
  useEffect(() => {
    const { amount, price } = sellForm.watch();
    if (amount && price) {
      const total = calculateTotal(amount, price);
      sellForm.setValue('total', total);
    }
  }, [sellForm.watch('amount'), sellForm.watch('price')]);
  
  // Simulate price updates
  useEffect(() => {
    const interval = setInterval(() => {
      const change = (Math.random() * 2 - 1) * 0.5;
      const newPrice = parseFloat((marketData.currentPrice + change).toFixed(2));
      const direction = change > 0 ? 'up' : 'down';
      
      setPriceUpdates(prev => [
        { price: newPrice, direction, timestamp: new Date().toISOString() },
        ...prev.slice(0, 9)
      ]);
    }, 5000);
    
    return () => clearInterval(interval);
  }, []);
  
  // Form submission handler
  const onSubmit = async (values: OrderFormValues) => {
    setIsSubmitting(true);
    
    try {
      // In a real implementation, this would call an API
      console.log(`${activeTab.toUpperCase()} order submitted:`, values);
      
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Show success toast
      toast({
        title: `${activeTab === 'buy' ? 'Buy' : 'Sell'} order placed successfully`,
        description: `${values.amount} oz of gold ${activeTab === 'buy' ? 'purchased' : 'sold'} at $${values.price} per oz.`,
      });
      
      // Reset form
      activeForm.reset({
        amount: '',
        price: marketData.currentPrice.toString(),
        total: '',
      });
    } catch (error) {
      console.error('Error submitting order:', error);
      toast({
        title: "Order failed",
        description: "There was an error processing your order. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-4">
      {/* Chart Section */}
      <Card className="md:col-span-2 p-4">
        <Heading size="md" className="mb-4">XAU/USD Real-Time Chart</Heading>
        <div className="bg-slate-100 dark:bg-slate-800 h-80 rounded-md flex items-center justify-center">
          <p className="text-slate-500 dark:text-slate-400">Price Chart Loading...</p>
        </div>
        
        <div className="mt-4 grid grid-cols-3 gap-4">
          <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded-md">
            <p className="text-xs text-slate-500 dark:text-slate-400">Current Price</p>
            <p className="text-lg font-semibold text-green-600 dark:text-green-400">
              ${priceUpdates[0]?.price || marketData.currentPrice}
            </p>
          </div>
          <div className="bg-slate-50 dark:bg-slate-800 p-3 rounded-md">
            <p className="text-xs text-slate-500 dark:text-slate-400">24h Change</p>
            <p className="text-lg font-semibold text-green-600 dark:text-green-400">+{marketData.dayChange}%</p>
          </div>
          <div className="bg-slate-50 dark:bg-slate-800 p-3 rounded-md">
            <p className="text-xs text-slate-500 dark:text-slate-400">24h Volume</p>
            <p className="text-lg font-semibold">{marketData.dayVolume} oz</p>
          </div>
        </div>
        
        {/* Recent Price Updates */}
        <div className="mt-4">
          <Heading size="xs" className="mb-2">Recent Price Updates</Heading>
          <div className="h-32 overflow-y-auto border rounded-md p-2">
            {priceUpdates.length > 0 ? (
              <div className="space-y-2">
                {priceUpdates.map((update, index) => (
                  <div key={index} className="flex justify-between items-center text-sm">
                    <span className="text-slate-500">
                      {new Date(update.timestamp).toLocaleTimeString()}
                    </span>
                    <span className={update.direction === 'up' ? 'text-green-600' : 'text-red-600'}>
                      ${update.price}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-slate-500 py-8">Waiting for price updates...</p>
            )}
          </div>
        </div>
      </Card>
      
      {/* Order Form */}
      <Card className="p-4">
        <Tabs defaultValue="buy" onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="buy">Buy Gold</TabsTrigger>
            <TabsTrigger value="sell">Sell Gold</TabsTrigger>
          </TabsList>
          
          <TabsContent value="buy">
            <Heading size="sm" className="mb-4">Buy XAU/USD</Heading>
            <Form {...buyForm}>
              <form onSubmit={buyForm.handleSubmit(onSubmit)} className="space-y-3">
                <FormField
                  control={buyForm.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Amount (oz)</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="0.00" 
                          {...field}
                          type="number"
                          step="0.01" 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={buyForm.control}
                  name="price"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Price (USD)</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="0.00" 
                          {...field}
                          type="number"
                          step="0.01" 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={buyForm.control}
                  name="total"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Total (USD)</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="0.00" 
                          {...field}
                          readOnly
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <Button 
                  type="submit" 
                  variant="gold" 
                  className="w-full mt-4"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    "Buy Gold"
                  )}
                </Button>
              </form>
            </Form>
          </TabsContent>
          
          <TabsContent value="sell">
            <Heading size="sm" className="mb-4">Sell XAU/USD</Heading>
            <Form {...sellForm}>
              <form onSubmit={sellForm.handleSubmit(onSubmit)} className="space-y-3">
                <FormField
                  control={sellForm.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Amount (oz)</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="0.00" 
                          {...field}
                          type="number"
                          step="0.01" 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={sellForm.control}
                  name="price"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Price (USD)</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="0.00" 
                          {...field}
                          type="number"
                          step="0.01" 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={sellForm.control}
                  name="total"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Total (USD)</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="0.00" 
                          {...field}
                          readOnly
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <Button 
                  type="submit" 
                  variant="destructive" 
                  className="w-full mt-4"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    "Sell Gold"
                  )}
                </Button>
              </form>
            </Form>
          </TabsContent>
        </Tabs>
        
        <div className="mt-6 pt-4 border-t">
          <Heading size="xs" className="mb-2">Market Orders</Heading>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Best Bid:</span>
              <span className="font-medium">${marketData.bestBid}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Best Ask:</span>
              <span className="font-medium">${marketData.bestAsk}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Spread:</span>
              <span className="font-medium">${marketData.spread} ({marketData.spreadPercent}%)</span>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
