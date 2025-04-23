import React, { useState } from 'react';
import Card, { CardContent, CardHeader, CardTitle } from './ui/Card';
import Input from './ui/Input';
import Button from './ui/Button';
import { cn } from '../lib/utils';

type TabType = 'buy' | 'sell';

const Calculator = () => {
  const [activeTab, setActiveTab] = useState<TabType>('buy');
  const [amount, setAmount] = useState<string>('');
  const [unit, setUnit] = useState<'gram' | 'sout'>('gram');
  
  // Mock current gold price data
  const goldPrice = {
    buy: 4250000, // تومان per gram
    sell: 4200000, // تومان per gram
    fee: 0.5, // 0.5% fee
  };
  
  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Allow only numbers and a single decimal point
    if (/^\d*\.?\d*$/.test(value) || value === '') {
      setAmount(value);
    }
  };
  
  const calculateTotal = () => {
    if (!amount) return 0;
    
    const amountInGrams = unit === 'sout' ? Number(amount) / 1000 : Number(amount);
    const basePrice = activeTab === 'buy' ? goldPrice.buy : goldPrice.sell;
    const totalBeforeFee = amountInGrams * basePrice;
    
    // Apply fee only for buy
    if (activeTab === 'buy') {
      return totalBeforeFee * (1 + goldPrice.fee / 100);
    }
    
    return totalBeforeFee;
  };
  
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('fa-IR').format(Math.round(price));
  };
  
  return (
    <Card variant="success" className="overflow-hidden">
      <CardHeader className="border-b border-success/15 pb-3">
        <CardTitle className="text-center w-full">محاسبه قیمت طلای آبشده</CardTitle>
      </CardHeader>
      
      <CardContent className="pt-4">
        {/* Tabs */}
        <div className="flex items-center justify-center mb-6 bg-white/30 rounded-xl p-1">
          <button
            onClick={() => setActiveTab('buy')}
            className={cn(
              'w-1/2 py-2 rounded-lg text-sm font-medium transition-all',
              activeTab === 'buy' 
                ? 'bg-success text-white' 
                : 'bg-transparent text-dark-400 hover:bg-success/10'
            )}
          >
            خرید
          </button>
          <button
            onClick={() => setActiveTab('sell')}
            className={cn(
              'w-1/2 py-2 rounded-lg text-sm font-medium transition-all',
              activeTab === 'sell' 
                ? 'bg-danger text-white' 
                : 'bg-transparent text-dark-400 hover:bg-danger/10'
            )}
          >
            فروش
          </button>
        </div>
        
        {/* Amount Input */}
        <div className="mb-6">
          <div className="mb-2 flex justify-between">
            <label className="text-dark-400 text-sm">مقدار طلا:</label>
            <div className="flex space-x-2 rtl:space-x-reverse">
              <button
                onClick={() => setUnit('gram')}
                className={cn(
                  'px-2 text-xs rounded',
                  unit === 'gram' ? 'bg-secondary/20 text-secondary' : 'bg-gray-100'
                )}
              >
                گرم
              </button>
              <button
                onClick={() => setUnit('sout')}
                className={cn(
                  'px-2 text-xs rounded',
                  unit === 'sout' ? 'bg-secondary/20 text-secondary' : 'bg-gray-100'
                )}
              >
                سوت
              </button>
            </div>
          </div>
          
          <div className="relative">
            <Input
              value={amount}
              onChange={handleAmountChange}
              placeholder={unit === 'gram' ? "مثال: 1.5" : "مثال: 150"}
              inputClassName="text-left"
              rightElement={
                <span className="text-dark-400 text-sm">
                  {unit === 'gram' ? 'گرم' : 'سوت'}
                </span>
              }
            />
          </div>
        </div>
        
        {/* Price Info */}
        <div className="bg-white/50 rounded-xl p-3 mb-6 space-y-2">
          <div className="flex justify-between">
            <span className="text-dark-400 text-sm">قیمت هر گرم:</span>
            <span className="text-dark-400 font-medium">
              {formatPrice(activeTab === 'buy' ? goldPrice.buy : goldPrice.sell)} تومان
            </span>
          </div>
          
          {activeTab === 'buy' && (
            <div className="flex justify-between">
              <span className="text-dark-400 text-sm">کارمزد ({goldPrice.fee}%):</span>
              <span className="text-dark-400 font-medium">
                {formatPrice(calculateTotal() - (Number(amount || 0) * (unit === 'sout' ? goldPrice.buy / 1000 : goldPrice.buy)))} تومان
              </span>
            </div>
          )}
          
          <div className="flex justify-between border-t border-success/10 pt-2 mt-2">
            <span className="text-dark-400 font-medium">مبلغ کل:</span>
            <span className="text-success font-bold">
              {formatPrice(calculateTotal())} تومان
            </span>
          </div>
        </div>
        
        {/* Action Button */}
        <Button 
          variant={activeTab === 'buy' ? 'primary' : 'danger'} 
          fullWidth 
          size="lg"
          disabled={!amount || Number(amount) <= 0}
        >
          {activeTab === 'buy' ? 'ثبت سفارش خرید' : 'ثبت سفارش فروش'}
        </Button>
        
        {/* Fee Info */}
        <p className="text-xs text-center text-dark-400 mt-4">
          {activeTab === 'buy' 
            ? 'کارمزد خرید: نیم درصد • بدون هزینه تحویل فیزیکی'
            : 'بدون کارمزد فروش • واریز وجه فوری'}
        </p>
      </CardContent>
    </Card>
  );
};

export default Calculator; 