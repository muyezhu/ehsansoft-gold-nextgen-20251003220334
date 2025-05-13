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
import { Spinner } from '@repo/ui/spinner';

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
  
  // Order response from server
  const [orderResponse, setOrderResponse] = useState<Order | null>(null);
  
  // Error states
  const [errors, setErrors] = useState({
    wallet: '',
    price: '',
    order: ''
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
        setErrors(prev => ({ ...prev, wallet: '' }));
        
        try {
          const walletData = await WalletService.getWallet();
          setWallet(walletData);
        } catch (err: any) {
          setErrors(prev => ({ ...prev, wallet: err.message || 'Failed to load wallet data' }));
        } finally {
          setIsLoading(prev => ({ ...prev, wallet: false }));
        }
        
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
    setIsLoading(prev => ({ ...prev, refreshingPrice: true, prices: true }));
    setErrors(prev => ({ ...prev, price: '' }));
    
    try {
      const priceData = await PricesService.getCurrentPrice(selectedAsset);
      setPrice(priceData.price);
    } catch (err: any) {
      setErrors(prev => ({ ...prev, price: err.message || 'Failed to update price' }));
      toast({
        title: 'Price Error',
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
    setErrors(prev => ({ ...prev, order: '' }));
    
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
      
      // Save order response
      setOrderResponse(order);
      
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
      
      // Update wallet data to reflect the changes
      await refreshWalletData();
      
      // Go to final confirmation step
      setCurrentStep(4);
    } catch (err: any) {
      setErrors(prev => ({ ...prev, order: err.message || 'Failed to submit order' }));
      toast({
        title: 'Order Error',
        description: err.message || 'Failed to submit order',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(prev => ({ ...prev, submitting: false }));
    }
  };
  
  const refreshWalletData = async () => {
    try {
      const walletData = await WalletService.getWallet();
      setWallet(walletData);
    } catch (err) {
      console.error('Failed to refresh wallet data:', err);
    }
  };
  
  // Determine if can go to next step
  const canGoNext = () => {
    switch (currentStep) {
      case 0: // Order type
        return !!orderType;
      case 1: // Asset selection
        return !!selectedAsset;
      case 2: // Amount
        if (!amount || parseFloat(amount) <= 0) return false;
        if (orderType === 'buy' && total <= 0) return false;
        return true;
      case 3: // Review
        return !isLoading.submitting;
      default:
        return true;
    }
  };
  
  const handleNext = () => {
    if (canGoNext() && currentStep < TRADE_STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };
  
  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };
  
  const handleSubmit = () => {
    if (currentStep === 3) {
      submitOrder();
    } else {
      handleNext();
    }
  };
  
  const handleReset = () => {
    setCurrentStep(0);
    setAmount('');
    setOrderResponse(null);
    setErrors({
      wallet: '',
      price: '',
      order: ''
    });
  };
  
  const renderStepContent = () => {
    switch (currentStep) {
      case 0: // Order type
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Select order type</h3>
            <div className="grid grid-cols-2 gap-4">
              <Button
                variant={orderType === 'buy' ? 'default' : 'outline'}
                className="h-20 flex flex-col items-center justify-center"
                onClick={() => setOrderType('buy')}
              >
                <ArrowRight className="mb-2" />
                <span>Buy</span>
              </Button>
              <Button
                variant={orderType === 'sell' ? 'default' : 'outline'}
                className="h-20 flex flex-col items-center justify-center"
                onClick={() => setOrderType('sell')}
              >
                <ArrowRight className="mb-2 transform rotate-180" />
                <span>Sell</span>
              </Button>
            </div>
          </div>
        );
      
      case 1: // Asset selection
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Select asset</h3>
            <div className="grid grid-cols-2 gap-4">
              {AVAILABLE_ASSETS.map(asset => (
                <Button
                  key={asset}
                  variant={selectedAsset === asset ? 'default' : 'outline'}
                  className="h-20 flex flex-col items-center justify-center"
                  onClick={() => setSelectedAsset(asset)}
                >
                  <span className="mb-2">{asset}</span>
                  <span className="text-xs opacity-70">
                    {asset === 'XAU' ? 'Gold' : 'Silver'}
                  </span>
                </Button>
              ))}
            </div>
          </div>
        );
      
      case 2: // Amount
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Enter amount</h3>
            
            {isLoading.wallet ? (
              <div className="flex items-center justify-center p-4">
                <Spinner className="mr-2" />
                <span>Loading wallet...</span>
              </div>
            ) : errors.wallet ? (
              <div className="text-destructive flex items-center p-4 border border-destructive rounded-md">
                <AlertCircle className="mr-2" size={16} />
                <span>{errors.wallet}</span>
              </div>
            ) : (
              <div className="p-4 border rounded-md">
                <div className="flex justify-between mb-2">
                  <span>Available {orderType === 'buy' ? 'IRT' : selectedAsset}:</span>
                  <span className="font-medium">
                    {orderType === 'buy' 
                      ? getBalance('IRT').toLocaleString() + ' IRT'
                      : getBalance(selectedAsset).toLocaleString() + ' ' + selectedAsset}
                  </span>
                </div>
              </div>
            )}
            
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="amount">Amount ({selectedAsset})</label>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={handleMaxClick}
                  disabled={isLoading.wallet || !!errors.wallet}
                >
                  Max
                </Button>
              </div>
              <Input
                id="amount"
                value={amount}
                onChange={(e) => handleAmountChange(e.target.value)}
                placeholder={`Enter ${selectedAsset} amount`}
                disabled={isLoading.wallet || !!errors.wallet}
              />
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label>Current price</label>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={refreshPrice}
                  disabled={isLoading.refreshingPrice}
                >
                  {isLoading.refreshingPrice ? (
                    <Spinner className="mr-2" size={14} />
                  ) : (
                    <RefreshCw size={14} className="mr-2" />
                  )}
                  Refresh
                </Button>
              </div>
              
              {isLoading.prices && !isLoading.refreshingPrice ? (
                <div className="flex items-center justify-center p-2">
                  <Spinner className="mr-2" size={14} />
                  <span>Loading price...</span>
                </div>
              ) : errors.price ? (
                <div className="text-destructive flex items-center p-2 border border-destructive rounded-md">
                  <AlertCircle className="mr-2" size={14} />
                  <span>{errors.price}</span>
                </div>
              ) : (
                <div className="p-2 border rounded-md">
                  <span className="font-medium">
                    {price.toLocaleString()} IRT per {selectedAsset}
                  </span>
                </div>
              )}
            </div>
            
            {orderType === 'buy' && amount && price > 0 && (
              <div className="p-4 border rounded-md bg-muted/30">
                <div className="flex justify-between">
                  <span>Total cost:</span>
                  <span className="font-medium">{total.toLocaleString()} IRT</span>
                </div>
              </div>
            )}
          </div>
        );
      
      case 3: // Review
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Review your order</h3>
            
            <div className="space-y-4 p-4 border rounded-md">
              <div className="flex justify-between">
                <span>Order type:</span>
                <Badge variant={orderType === 'buy' ? 'default' : 'secondary'}>
                  {orderType === 'buy' ? 'Buy' : 'Sell'}
                </Badge>
              </div>
              
              <div className="flex justify-between">
                <span>Asset:</span>
                <span className="font-medium">{selectedAsset}</span>
              </div>
              
              <div className="flex justify-between">
                <span>Amount:</span>
                <span className="font-medium">{parseFloat(amount).toLocaleString()} {selectedAsset}</span>
              </div>
              
              <div className="flex justify-between">
                <span>Price per {selectedAsset}:</span>
                <span className="font-medium">{price.toLocaleString()} IRT</span>
              </div>
              
              {orderType === 'buy' && (
                <div className="flex justify-between font-medium pt-2 border-t">
                  <span>Total cost:</span>
                  <span>{total.toLocaleString()} IRT</span>
                </div>
              )}
            </div>
            
            {errors.order && (
              <div className="text-destructive flex items-center p-4 border border-destructive rounded-md">
                <AlertCircle className="mr-2" size={16} />
                <span>{errors.order}</span>
              </div>
            )}
          </div>
        );
      
      case 4: // Confirmation
        return (
          <div className="space-y-4">
            <div className="flex flex-col items-center justify-center py-8">
              <div className="rounded-full bg-green-100 p-4 mb-4">
                <Check className="h-10 w-10 text-green-600" />
              </div>
              
              <h3 className="text-xl font-medium text-center">
                {orderType === 'buy' ? 'Purchase' : 'Sale'} Successful!
              </h3>
              
              <p className="text-center text-muted-foreground">
                Your {orderType} order has been placed successfully.
              </p>
            </div>
            
            <div className="space-y-4 p-4 border rounded-md">
              <div className="flex justify-between">
                <span>Order ID:</span>
                <span className="font-medium">{orderResponse?.order_id || 'N/A'}</span>
              </div>
              
              <div className="flex justify-between">
                <span>Order type:</span>
                <Badge variant={orderType === 'buy' ? 'default' : 'secondary'}>
                  {orderType === 'buy' ? 'Buy' : 'Sell'}
                </Badge>
              </div>
              
              <div className="flex justify-between">
                <span>Asset:</span>
                <span className="font-medium">{selectedAsset}</span>
              </div>
              
              <div className="flex justify-between">
                <span>Status:</span>
                <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
                  {orderResponse?.status || 'Pending'}
                </Badge>
              </div>
              
              <div className="flex justify-between">
                <span>Amount:</span>
                <span className="font-medium">
                  {(orderResponse?.quantity || parseFloat(amount)).toLocaleString()} {selectedAsset}
                </span>
              </div>
              
              {orderType === 'buy' && (
                <div className="flex justify-between font-medium pt-2 border-t">
                  <span>Total cost:</span>
                  <span>{(orderResponse?.total_amount || total).toLocaleString()} IRT</span>
                </div>
              )}
            </div>
          </div>
        );
      
      default:
        return null;
    }
  };
  
  const renderActionButtons = () => {
    return (
      <div className="flex justify-between pt-6">
        {currentStep > 0 && currentStep < 4 ? (
          <Button
            variant="outline"
            onClick={handlePrevious}
            disabled={isLoading.submitting}
          >
            <ChevronLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
        ) : (
          <div></div>
        )}
        
        {currentStep < 4 ? (
          <Button
            onClick={handleSubmit}
            disabled={!canGoNext() || isLoading.submitting}
          >
            {isLoading.submitting ? (
              <>
                <Spinner className="mr-2 h-4 w-4" />
                Processing...
              </>
            ) : currentStep === 3 ? (
              <>
                Confirm Order
                <Check className="ml-2 h-4 w-4" />
              </>
            ) : (
              <>
                Next
                <ChevronRight className="ml-2 h-4 w-4" />
              </>
            )}
          </Button>
        ) : (
          <Button onClick={handleReset} className="w-full">
            Place Another Order
          </Button>
        )}
      </div>
    );
  };
  
  // Render step indicators
  const renderStepIndicators = () => {
    return (
      <div className="flex items-center justify-center mb-6">
        {TRADE_STEPS.map((step, index) => (
          <div key={step.id} className="flex items-center">
            <div
              className={cn(
                "flex items-center justify-center w-8 h-8 rounded-full transition-colors",
                index === currentStep
                  ? "bg-primary text-primary-foreground"
                  : index < currentStep
                  ? "bg-primary/20 text-primary"
                  : "bg-muted text-muted-foreground"
              )}
            >
              {index < currentStep ? (
                <Check className="h-4 w-4" />
              ) : (
                <span>{index + 1}</span>
              )}
            </div>
            
            {index < TRADE_STEPS.length - 1 && (
              <div 
                className={cn(
                  "w-8 h-1 mx-1",
                  index < currentStep
                    ? "bg-primary/20"
                    : "bg-muted"
                )}
              />
            )}
          </div>
        ))}
      </div>
    );
  };
  
  return (
    <Card className="p-6">
      {/* Only show step indicators on larger screens */}
      {!isMobile && renderStepIndicators()}
      
      {/* Show only the step title on mobile */}
      {isMobile && (
        <div className="text-center mb-4">
          <h3 className="font-medium">{TRADE_STEPS[currentStep].title}</h3>
          <p className="text-sm text-muted-foreground">
            Step {currentStep + 1} of {TRADE_STEPS.length}
          </p>
        </div>
      )}
      
      {/* Step content */}
      <div className="min-h-[400px]">
        {renderStepContent()}
      </div>
      
      {/* Action buttons */}
      {renderActionButtons()}
    </Card>
  );
} 