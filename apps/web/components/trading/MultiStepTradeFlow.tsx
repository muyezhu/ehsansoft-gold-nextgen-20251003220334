'use client';

import { useState, useEffect, useMemo } from 'react';
import { ChevronRight, ChevronLeft, Check, AlertCircle, RefreshCw, Wallet, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { OrdersService, Order, OrderType, Asset } from '@/lib/services/orders';
import { PricesService } from '@/lib/services/prices';
import { WalletService, WalletDetails } from '@/lib/services/wallet';
import { toast } from '@/components/ui/use-toast';
import { useMediaQuery } from '@/hooks/useMediaQuery';

// Available assets
const AVAILABLE_ASSETS: Asset[] = ['XAU', 'XAG'];

// Define step interfaces
interface Step {
  id: string;
  title: string;
  description: string;
}

// Define steps for the trade flow
const TRADE_STEPS: Step[] = [
  {
    id: 'order-type',
    title: 'Order Type',
    description: 'Select buy or sell'
  },
  {
    id: 'asset-selection',
    title: 'Asset',
    description: 'Choose asset'
  },
  {
    id: 'amount',
    title: 'Amount',
    description: 'Enter amount'
  },
  {
    id: 'review',
    title: 'Review',
    description: 'Review order'
  },
  {
    id: 'confirmation',
    title: 'Confirmation',
    description: 'Order placed'
  }
];

export interface MultiStepTradeFlowProps {
  onComplete?: (order: Order) => void;
  initialStep?: number;
  initialOrderType?: OrderType;
  initialAsset?: Asset;
}

export function MultiStepTradeFlow({
  onComplete,
  initialStep = 0,
  initialOrderType = 'buy',
  initialAsset = 'XAU'
}: MultiStepTradeFlowProps) {
  // State for current step
  const [currentStep, setCurrentStep] = useState(initialStep);
  
  // State for user selections
  const [orderType, setOrderType] = useState<OrderType>(initialOrderType);
  const [selectedAsset, setSelectedAsset] = useState<Asset>(initialAsset);
  const [amount, setAmount] = useState<string>('');
  const [price, setPrice] = useState<number>(0);
  const [total, setTotal] = useState<number>(0);
  
  // State for data
  const [wallet, setWallet] = useState<WalletDetails | null>(null);
  
  // Loading states
  const [isLoading, setIsLoading] = useState({
    wallet: true,
    prices: true,
    submitting: false,
    refreshingPrice: false
  });
  
  // Check if we're on mobile using our custom hook
  const isMobile = useMediaQuery('(max-width: 640px)');
  
  // Calculate total when amount or price changes
  useEffect(() => {
    const numAmount = parseFloat(amount) || 0;
    setTotal(numAmount * price);
  }, [amount, price]);
  
  // Fetch initial data
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        // Fetch wallet
        setIsLoading(prev => ({ ...prev, wallet: true }));
        const walletData = await WalletService.getWallet();
        setWallet(walletData);
        setIsLoading(prev => ({ ...prev, wallet: false }));
        
        // Fetch price
        await refreshPrice();
      } catch (err: any) {
        toast({
          title: 'Error',
          description: err.message || 'Failed to load initial data',
          variant: 'destructive'
        });
      }
    };
    
    fetchInitialData();
  }, []);
  
  // Update price when asset changes
  useEffect(() => {
    refreshPrice();
  }, [selectedAsset]);
  
  // Refresh price
  const refreshPrice = async () => {
    setIsLoading(prev => ({ ...prev, refreshingPrice: true }));
    
    try {
      const priceData = await PricesService.getCurrentPrice(selectedAsset);
      setPrice(priceData.price);
    } catch (err: any) {
      toast({
        title: 'Error',
        description: err.message || 'Failed to update price',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(prev => ({ ...prev, refreshingPrice: false, prices: false }));
    }
  };
  
  // Handle amount input change
  const handleAmountChange = (value: string) => {
    // Allow only numbers and up to 8 decimal places
    if (/^(\d+)?(\.\d{0,8})?$/.test(value) || value === '') {
      setAmount(value);
    }
  };
  
  // Handle max button click
  const handleMaxClick = () => {
    if (!wallet) return;
    
    if (orderType === 'buy') {
      // Find IRT balance
      const irtBalance = wallet.balances.find(b => b.currency === 'IRT');
      if (irtBalance) {
        const maxAmount = irtBalance.amount / price;
        setAmount(maxAmount.toFixed(6));
      }
    } else if (orderType === 'sell') {
      // Find asset balance
      const assetBalance = wallet.balances.find(b => b.currency === selectedAsset);
      if (assetBalance) {
        setAmount(assetBalance.amount.toFixed(6));
      }
    }
  };
  
  // Get balance for a specific currency
  const getBalance = (currency: string): number => {
    if (!wallet) return 0;
    const balance = wallet.balances.find(b => b.currency === currency);
    return balance ? balance.amount : 0;
  };
  
  // Submit order
  const submitOrder = async () => {
    setIsLoading(prev => ({ ...prev, submitting: true }));
    
    try {
      const numAmount = parseFloat(amount);
      
      // Validate input
      if (!numAmount || numAmount <= 0) {
        throw new Error('Please enter a valid amount');
      }
      
      // Validate balance
      if (!wallet) {
        throw new Error('Wallet information is not available');
      }
      
      if (orderType === 'buy') {
        const irtBalance = wallet.balances.find(b => b.currency === 'IRT');
        if (!irtBalance || irtBalance.amount < total) {
          throw new Error('Insufficient IRT balance');
        }
      } else {
        const assetBalance = wallet.balances.find(b => b.currency === selectedAsset);
        if (!assetBalance || assetBalance.amount < numAmount) {
          throw new Error(`Insufficient ${selectedAsset} balance`);
        }
      }
      
      // Create order
      const order = await OrdersService.createOrder({
        order_type: orderType,
        asset: selectedAsset,
        quantity: numAmount,
        // Only include price for sell orders, buy orders use market price
        price: orderType === 'sell' ? price : undefined
      });
      
      // Show success message
      toast({
        title: 'Success',
        description: `Your ${orderType} order for ${numAmount} ${selectedAsset} has been submitted`,
        variant: 'default'
      });
      
      // Call onComplete callback if provided
      if (onComplete) {
        onComplete(order);
      }
      
      // Go to final confirmation step
      setCurrentStep(4);
    } catch (err: any) {
      toast({
        title: 'Error',
        description: err.message || 'Failed to submit order',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(prev => ({ ...prev, submitting: false }));
    }
  };
  
  // Determine if can go to next step
  const canGoNext = useMemo(() => {
    switch (currentStep) {
      case 0: // Select order type
        return Boolean(orderType);
      case 1: // Select asset
        return Boolean(selectedAsset);
      case 2: // Enter amount
        return Boolean(amount) && parseFloat(amount) > 0;
      case 3: // Review
        return true;
      default:
        return false;
    }
  }, [currentStep, orderType, selectedAsset, amount]);
  
  // Handle next step
  const handleNext = () => {
    if (currentStep < TRADE_STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };
  
  // Handle previous step
  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };
  
  // Handle order submission from review step
  const handleSubmit = () => {
    if (currentStep === 3) {
      submitOrder();
    }
  };
  
  // Reset the form
  const handleReset = () => {
    setOrderType('buy');
    setSelectedAsset('XAU');
    setAmount('');
    setCurrentStep(0);
  };
  
  // Render step content
  const renderStepContent = () => {
    switch (currentStep) {
      case 0: // Select order type
        return (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold">Select Order Type</h2>
            <p className="text-gray-500">Choose whether you want to buy or sell</p>
            
            <div className="grid grid-cols-2 gap-4 mt-4">
              <Button
                size="lg"
                variant={orderType === 'buy' ? 'default' : 'outline'}
                className="h-24 flex flex-col items-center justify-center gap-2"
                onClick={() => setOrderType('buy')}
              >
                <Wallet className="h-6 w-6" />
                <span>Buy</span>
              </Button>
              
              <Button
                size="lg"
                variant={orderType === 'sell' ? 'default' : 'outline'}
                className="h-24 flex flex-col items-center justify-center gap-2"
                onClick={() => setOrderType('sell')}
              >
                <ArrowRight className="h-6 w-6" />
                <span>Sell</span>
              </Button>
            </div>
          </div>
        );
        
      case 1: // Select asset
        return (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold">Select Asset</h2>
            <p className="text-gray-500">Choose the asset you want to {orderType}</p>
            
            <div className="grid grid-cols-2 gap-4 mt-4">
              {AVAILABLE_ASSETS.map((asset) => (
                <Button
                  key={asset}
                  size="lg"
                  variant={selectedAsset === asset ? 'default' : 'outline'}
                  className="h-24 flex flex-col items-center justify-center gap-2"
                  onClick={() => setSelectedAsset(asset)}
                >
                  <span className="text-2xl font-bold">{asset}</span>
                  <span>{asset === 'XAU' ? 'Gold' : 'Silver'}</span>
                </Button>
              ))}
            </div>
            
            <div className="mt-6">
              <p className="text-sm text-gray-500">Available balance:</p>
              <div className="grid grid-cols-2 gap-4 mt-2">
                <div className="bg-gray-100 rounded-lg p-4">
                  <p className="text-sm text-gray-500">IRT</p>
                  <p className="text-lg font-bold">{getBalance('IRT').toLocaleString()} IRT</p>
                </div>
                <div className="bg-gray-100 rounded-lg p-4">
                  <p className="text-sm text-gray-500">{selectedAsset}</p>
                  <p className="text-lg font-bold">{getBalance(selectedAsset).toLocaleString()} {selectedAsset}</p>
                </div>
              </div>
            </div>
          </div>
        );
        
      case 2: // Enter amount
        return (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold">Enter Amount</h2>
            <p className="text-gray-500">Specify the amount you want to {orderType}</p>
            
            <div className="flex items-center justify-between mt-6">
              <p className="text-sm font-medium">Current Price</p>
              <div className="flex items-center">
                <span className="font-bold">{price.toLocaleString()} IRT</span>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={refreshPrice}
                  disabled={isLoading.refreshingPrice}
                  className="ml-2 h-8 w-8"
                >
                  <RefreshCw className={cn("h-4 w-4", isLoading.refreshingPrice && "animate-spin")} />
                </Button>
              </div>
            </div>
            
            <div className="mt-4">
              <div className="flex items-center justify-between">
                <label htmlFor="amount" className="text-sm font-medium">
                  Amount ({selectedAsset})
                </label>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={handleMaxClick}
                  className="h-6 px-2 text-xs"
                >
                  Max
                </Button>
              </div>
              <div className="mt-1 relative">
                <Input
                  id="amount"
                  type="text"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => handleAmountChange(e.target.value)}
                  className="pr-16"
                />
                <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none">
                  <span className="text-gray-500">{selectedAsset}</span>
                </div>
              </div>
            </div>
            
            <div className="mt-4 bg-gray-100 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">Total</p>
                <p className="font-bold">{total.toLocaleString()} IRT</p>
              </div>
            </div>
            
            <div className="mt-2">
              <p className="text-sm text-gray-500">Available balance:</p>
              <div className="grid grid-cols-2 gap-4 mt-2">
                <div className="bg-gray-100 rounded-lg p-4">
                  <p className="text-sm text-gray-500">IRT</p>
                  <p className="text-lg font-bold">{getBalance('IRT').toLocaleString()} IRT</p>
                </div>
                <div className="bg-gray-100 rounded-lg p-4">
                  <p className="text-sm text-gray-500">{selectedAsset}</p>
                  <p className="text-lg font-bold">{getBalance(selectedAsset).toLocaleString()} {selectedAsset}</p>
                </div>
              </div>
            </div>
          </div>
        );
        
      case 3: // Review
        return (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold">Review Order</h2>
            <p className="text-gray-500">Please confirm your order details</p>
            
            <Card className="mt-6 p-6">
              <div className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-gray-500">Order Type</span>
                  <Badge variant={orderType === 'buy' ? 'default' : 'secondary'}>
                    {orderType.toUpperCase()}
                  </Badge>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-gray-500">Asset</span>
                  <span className="font-medium">{selectedAsset}</span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-gray-500">Amount</span>
                  <span className="font-medium">{parseFloat(amount).toFixed(6)} {selectedAsset}</span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-gray-500">Price</span>
                  <span className="font-medium">{price.toLocaleString()} IRT</span>
                </div>
                
                <div className="border-t border-gray-200 pt-4 mt-4">
                  <div className="flex justify-between">
                    <span className="font-medium">Total</span>
                    <span className="font-bold">{total.toLocaleString()} IRT</span>
                  </div>
                </div>
              </div>
            </Card>
            
            <div className="mt-4 bg-amber-50 border border-amber-200 rounded-lg p-4 flex">
              <AlertCircle className="h-5 w-5 text-amber-500 mr-2 flex-shrink-0" />
              <p className="text-sm text-amber-800">
                Please review your order details carefully. Once confirmed, your order will be processed immediately.
              </p>
            </div>
          </div>
        );
        
      case 4: // Confirmation
        return (
          <div className="space-y-6 text-center">
            <div className="mx-auto bg-green-100 rounded-full p-3 w-16 h-16 flex items-center justify-center">
              <Check className="h-8 w-8 text-green-600" />
            </div>
            
            <h2 className="text-2xl font-bold">Order Submitted</h2>
            <p className="text-gray-500">
              Your {orderType} order for {parseFloat(amount).toFixed(6)} {selectedAsset} has been submitted successfully
            </p>
            
            <Card className="mt-6 p-6">
              <div className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-gray-500">Order Type</span>
                  <Badge variant={orderType === 'buy' ? 'default' : 'secondary'}>
                    {orderType.toUpperCase()}
                  </Badge>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-gray-500">Asset</span>
                  <span className="font-medium">{selectedAsset}</span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-gray-500">Amount</span>
                  <span className="font-medium">{parseFloat(amount).toFixed(6)} {selectedAsset}</span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-gray-500">Total</span>
                  <span className="font-bold">{total.toLocaleString()} IRT</span>
                </div>
              </div>
            </Card>
            
            <div className="mt-6 flex gap-4">
              <Button variant="outline" className="flex-1" onClick={handleReset}>
                New Order
              </Button>
              <Button className="flex-1" onClick={() => onComplete && onComplete({} as Order)}>
                View Orders
              </Button>
            </div>
          </div>
        );
        
      default:
        return null;
    }
  };
  
  // Simplified steps for mobile view
  const visibleSteps = useMemo(() => {
    if (isMobile) {
      // On mobile, only show the current step, previous and next if they exist
      return TRADE_STEPS.filter((_, index) => {
        if (currentStep === 0) return index <= 1; // Current and next
        if (currentStep === TRADE_STEPS.length - 1) return index >= TRADE_STEPS.length - 2; // Previous and current
        return index >= currentStep - 1 && index <= currentStep + 1; // Previous, current, and next
      });
    }
    
    return TRADE_STEPS;
  }, [isMobile, currentStep]);
  
  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* Progress Indicator */}
      <div className="mb-8">
        {/* Mobile Step Indicator */}
        {isMobile && (
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-500">
              Step {currentStep + 1} of {TRADE_STEPS.length}
            </span>
            <span className="text-sm font-medium">
              {TRADE_STEPS[currentStep].title}
            </span>
          </div>
        )}
        
        {/* Progress Bar (simplified for mobile) */}
        <div className="w-full bg-gray-200 rounded-full h-2 mb-4">
          <div 
            className="bg-primary h-2 rounded-full transition-all duration-300"
            style={{ 
              width: `${(currentStep / (TRADE_STEPS.length - 1)) * 100}%` 
            }}
          ></div>
        </div>
        
        {/* Desktop Step Circles */}
        <div className={cn("flex items-center justify-between", isMobile && "hidden sm:flex")}>
          {TRADE_STEPS.map((step, index) => (
            <div 
              key={step.id} 
              className={cn(
                "flex items-center",
                index !== TRADE_STEPS.length - 1 && "flex-1",
              )}
            >
              <div
                className={cn(
                  "relative z-10 flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full border-2",
                  currentStep === index
                    ? "border-primary bg-primary text-primary-foreground"
                    : currentStep > index
                    ? "border-primary bg-primary/20 text-primary"
                    : "border-gray-300 bg-gray-100 text-gray-500"
                )}
              >
                {currentStep > index ? (
                  <Check className="h-4 w-4 sm:h-5 sm:w-5" />
                ) : (
                  <span className="text-xs sm:text-sm">{index + 1}</span>
                )}
              </div>
              
              {index !== TRADE_STEPS.length - 1 && (
                <div 
                  className={cn(
                    "h-0.5 w-full",
                    currentStep > index ? "bg-primary" : "bg-gray-300"
                  )}
                />
              )}
            </div>
          ))}
        </div>
        
        {/* Step Labels (hidden on mobile) */}
        <div className="mt-4 hidden md:flex justify-between">
          {TRADE_STEPS.map((step, index) => (
            <div 
              key={`label-${step.id}`}
              className={cn(
                "text-center text-xs flex-1",
                currentStep === index
                  ? "text-primary font-medium"
                  : currentStep > index
                  ? "text-primary/80"
                  : "text-gray-500"
              )}
            >
              {step.title}
            </div>
          ))}
        </div>
      </div>
      
      {/* Step Content */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-6 min-h-[350px] sm:min-h-[400px]">
        {renderStepContent()}
      </div>
      
      {/* Navigation Buttons */}
      {currentStep < 4 && (
        <div className="mt-6 flex justify-between">
          <Button
            variant="outline"
            onClick={handlePrevious}
            disabled={currentStep === 0}
            className="flex items-center"
            size={isMobile ? "default" : "default"}
          >
            <ChevronLeft className="mr-1 h-4 w-4" />
            {!isMobile && "Back"}
          </Button>
          
          {currentStep === 3 ? (
            <Button
              onClick={handleSubmit}
              disabled={!canGoNext || isLoading.submitting}
              className="flex items-center"
              size={isMobile ? "lg" : "default"}
            >
              {isLoading.submitting ? (
                <>
                  <RefreshCw className="mr-1 h-4 w-4 animate-spin" />
                  {isMobile ? "Submit" : "Submitting..."}
                </>
              ) : (
                <>
                  {isMobile ? "Confirm" : "Confirm Order"}
                  <Check className="ml-1 h-4 w-4" />
                </>
              )}
            </Button>
          ) : (
            <Button
              onClick={handleNext}
              disabled={!canGoNext}
              className="flex items-center"
              size={isMobile ? "default" : "default"}
            >
              {!isMobile && "Next"}
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          )}
        </div>
      )}
    </div>
  );
} 