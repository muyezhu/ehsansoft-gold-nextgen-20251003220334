import { Card } from '@/packages/ui/src/card';
import { Heading } from '@/packages/ui/src/heading';
import { Input } from '@/packages/ui/src/input';
import { Button } from '@/packages/ui/src/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/packages/ui/src/tabs';
import { useState } from 'react';

export default function CustomerBuySellCurrencyXAU18Buy() {
  const [formData, setFormData] = useState({
    amount: '',
    price: '',
    total: ''
  });
  
  const [activeTab, setActiveTab] = useState('buy');
  
  const handleChange = (e) => {
    const { name, value } = e.target;
    let newFormData = { ...formData, [name]: value };
    
    // Calculate total when amount or price changes
    if (name === 'amount' || name === 'price') {
      const amount = parseFloat(name === 'amount' ? value : formData.amount) || 0;
      const price = parseFloat(name === 'price' ? value : formData.price) || 0;
      newFormData.total = (amount * price).toFixed(2);
    }
    
    setFormData(newFormData);
  };
  
  const handleSubmit = (e) => {
    e.preventDefault();
    alert(`Order ${activeTab === 'buy' ? 'placed' : 'sold'}: ${JSON.stringify(formData)}`);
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
            <p className="text-lg font-semibold text-green-600 dark:text-green-400">$1,987.34</p>
          </div>
          <div className="bg-slate-50 dark:bg-slate-800 p-3 rounded-md">
            <p className="text-xs text-slate-500 dark:text-slate-400">24h Change</p>
            <p className="text-lg font-semibold text-green-600 dark:text-green-400">+1.23%</p>
          </div>
          <div className="bg-slate-50 dark:bg-slate-800 p-3 rounded-md">
            <p className="text-xs text-slate-500 dark:text-slate-400">24h Volume</p>
            <p className="text-lg font-semibold">234.5 oz</p>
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
            <form onSubmit={handleSubmit}>
              <div className="space-y-3">
                <div>
                  <label htmlFor="amount" className="block text-sm font-medium mb-1">Amount (oz)</label>
                  <Input 
                    id="amount" 
                    name="amount" 
                    value={formData.amount} 
                    onChange={handleChange} 
                    placeholder="0.00" 
                  />
                </div>
                <div>
                  <label htmlFor="price" className="block text-sm font-medium mb-1">Price (USD)</label>
                  <Input 
                    id="price" 
                    name="price" 
                    value={formData.price} 
                    onChange={handleChange} 
                    placeholder="0.00" 
                  />
                </div>
                <div>
                  <label htmlFor="total" className="block text-sm font-medium mb-1">Total (USD)</label>
                  <Input 
                    id="total" 
                    name="total" 
                    value={formData.total} 
                    onChange={handleChange} 
                    placeholder="0.00" 
                  />
                </div>
                <Button type="submit" variant="gold" className="w-full mt-4">
                  Buy Gold
                </Button>
              </div>
            </form>
          </TabsContent>
          
          <TabsContent value="sell">
            <Heading size="sm" className="mb-4">Sell XAU/USD</Heading>
            <form onSubmit={handleSubmit}>
              <div className="space-y-3">
                <div>
                  <label htmlFor="amount" className="block text-sm font-medium mb-1">Amount (oz)</label>
                  <Input 
                    id="amount" 
                    name="amount" 
                    value={formData.amount} 
                    onChange={handleChange} 
                    placeholder="0.00" 
                  />
                </div>
                <div>
                  <label htmlFor="price" className="block text-sm font-medium mb-1">Price (USD)</label>
                  <Input 
                    id="price" 
                    name="price" 
                    value={formData.price} 
                    onChange={handleChange} 
                    placeholder="0.00" 
                  />
                </div>
                <div>
                  <label htmlFor="total" className="block text-sm font-medium mb-1">Total (USD)</label>
                  <Input 
                    id="total" 
                    name="total" 
                    value={formData.total} 
                    onChange={handleChange} 
                    placeholder="0.00" 
                  />
                </div>
                <Button type="submit" variant="destructive" className="w-full mt-4">
                  Sell Gold
                </Button>
              </div>
            </form>
          </TabsContent>
        </Tabs>
        
        <div className="mt-6 pt-4 border-t">
          <Heading size="xs" className="mb-2">Market Orders</Heading>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Best Bid:</span>
              <span className="font-medium">$1,986.12</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Best Ask:</span>
              <span className="font-medium">$1,988.45</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Spread:</span>
              <span className="font-medium">$2.33 (0.12%)</span>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
