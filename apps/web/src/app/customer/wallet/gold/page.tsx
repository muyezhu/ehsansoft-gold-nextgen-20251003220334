import { Card } from '@/packages/ui/card';
import { Heading } from '@/packages/ui/heading';
import { Input } from '@/packages/ui/input';
import { Button } from '@/packages/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/packages/ui/tabs';
import { useState } from 'react';

export default function CustomerWalletGold() {
  const [activeTab, setActiveTab] = useState<string>('balance');
  
  // Mock data
  const goldBalance = {
    amount: 2.45,
    valueUSD: 4923.56,
    valueIRT: 2461780000,
    pricePerOz: 1987.34,
  };
  
  const transactions = [
    { id: 1, date: '2023-04-18 14:32', type: 'Buy', amount: 0.5, price: 1985.23, status: 'completed' },
    { id: 2, date: '2023-04-15 09:12', type: 'Sell', amount: 0.2, price: 1992.45, status: 'completed' },
    { id: 3, date: '2023-04-10 16:45', type: 'Buy', amount: 1.0, price: 1978.90, status: 'completed' },
    { id: 4, date: '2023-04-05 11:23', type: 'Transfer In', amount: 0.75, price: 1965.34, status: 'completed' },
    { id: 5, date: '2023-03-28 13:55', type: 'Buy', amount: 0.4, price: 1982.67, status: 'completed' },
  ];
  
  const priceHistory = [
    { date: '2023-04-01', price: 1972.45 },
    { date: '2023-04-05', price: 1965.34 },
    { date: '2023-04-10', price: 1978.90 },
    { date: '2023-04-15', price: 1992.45 },
    { date: '2023-04-18', price: 1985.23 },
  ];
  
  return (
    <div className="max-w-6xl mx-auto p-4">
      {/* Header with balance overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <Card className="p-6 md:col-span-2">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
            <div>
              <p className="text-sm text-slate-500">Gold Balance</p>
              <div className="flex items-baseline">
                <Heading size="xl" className="mr-2">{goldBalance.amount.toFixed(3)}</Heading>
                <span className="text-lg text-gold-600">oz</span>
              </div>
            </div>
            <div className="flex gap-2 mt-4 md:mt-0">
              <Button variant="gold">Buy</Button>
              <Button variant="outline">Sell</Button>
              <Button variant="outline">Transfer</Button>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-lg">
              <p className="text-sm text-slate-500">Value (USD)</p>
              <p className="text-lg font-semibold">${goldBalance.valueUSD.toLocaleString()}</p>
            </div>
            <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-lg">
              <p className="text-sm text-slate-500">Value (IRT)</p>
              <p className="text-lg font-semibold">{goldBalance.valueIRT.toLocaleString()} ﷼</p>
            </div>
            <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-lg">
              <p className="text-sm text-slate-500">Current Price</p>
              <p className="text-lg font-semibold">${goldBalance.pricePerOz.toLocaleString()}</p>
            </div>
          </div>
        </Card>
        
        <Card className="p-6">
          <Heading size="sm" className="mb-4">Quick Actions</Heading>
          <div className="space-y-3">
            <Button variant="outline" className="w-full justify-start">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M4 5a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-1.586a1 1 0 01-.707-.293l-1.121-1.121A2 2 0 0011.172 3H8.828a2 2 0 00-1.414.586L6.293 4.707A1 1 0 015.586 5H4zm6 9a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
              </svg>
              Request Physical Delivery
            </Button>
            <Button variant="outline" className="w-full justify-start">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z" clipRule="evenodd" />
              </svg>
              Convert to Currency
            </Button>
            <Button variant="outline" className="w-full justify-start">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M5 2a1 1 0 011 1v1h1a1 1 0 010 2H6v1a1 1 0 01-2 0V6H3a1 1 0 010-2h1V3a1 1 0 011-1zm0 10a1 1 0 011 1v1h1a1 1 0 110 2H6v1a1 1 0 11-2 0v-1H3a1 1 0 110-2h1v-1a1 1 0 011-1zM12 2a1 1 0 01.967.744L14.146 7.2 17.5 9.134a1 1 0 010 1.732l-3.354 1.935-1.18 4.455a1 1 0 01-1.933 0L9.854 12.8 6.5 10.866a1 1 0 010-1.732l3.354-1.935 1.18-4.455A1 1 0 0112 2z" clipRule="evenodd" />
              </svg>
              Gift Gold
            </Button>
            <Button variant="outline" className="w-full justify-start">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
              </svg>
              Set Up Auto-Buy
            </Button>
          </div>
        </Card>
      </div>
      
      {/* Tabs for transactions and chart */}
      <Card className="p-6">
        <Tabs defaultValue="transactions" onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="transactions">Transaction History</TabsTrigger>
            <TabsTrigger value="chart">Price Chart</TabsTrigger>
          </TabsList>
          
          <TabsContent value="transactions" className="space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 font-medium">Date</th>
                    <th className="text-left py-2 font-medium">Type</th>
                    <th className="text-right py-2 font-medium">Amount (oz)</th>
                    <th className="text-right py-2 font-medium">Price (USD)</th>
                    <th className="text-right py-2 font-medium">Value (USD)</th>
                    <th className="text-center py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map(tx => (
                    <tr key={tx.id} className="border-b hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="py-3 text-sm">{tx.date}</td>
                      <td className={`py-3 text-sm ${tx.type === 'Buy' ? 'text-green-600' : tx.type === 'Sell' ? 'text-red-500' : 'text-blue-500'}`}>
                        {tx.type}
                      </td>
                      <td className="py-3 text-sm text-right">{tx.amount.toFixed(3)}</td>
                      <td className="py-3 text-sm text-right">${tx.price.toLocaleString()}</td>
                      <td className="py-3 text-sm text-right">${(tx.amount * tx.price).toLocaleString()}</td>
                      <td className="py-3 text-sm text-center">
                        <span className="px-2 py-1 rounded-full text-xs bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300">
                          {tx.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            
            <div className="flex justify-center mt-4">
              <Button variant="outline" size="sm">Load More</Button>
            </div>
          </TabsContent>
          
          <TabsContent value="chart">
            <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-4 h-80 flex items-center justify-center">
              <p className="text-slate-500">Gold Price Chart Loading...</p>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
              <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-lg">
                <p className="text-sm text-slate-500">24h Change</p>
                <p className="text-lg font-semibold text-green-600">+$12.89 (+0.65%)</p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-lg">
                <p className="text-sm text-slate-500">7d Change</p>
                <p className="text-lg font-semibold text-green-600">+$37.45 (+1.89%)</p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-lg">
                <p className="text-sm text-slate-500">30d Change</p>
                <p className="text-lg font-semibold text-red-500">-$22.67 (-1.13%)</p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-lg">
                <p className="text-sm text-slate-500">YTD Change</p>
                <p className="text-lg font-semibold text-green-600">+$152.78 (+8.32%)</p>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </Card>
      
      {/* Allocation Summary */}
      <Card className="p-6 mt-6">
        <Heading size="sm" className="mb-4">Portfolio Allocation</Heading>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-lg">
            <div className="h-4 w-full bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
              <div className="h-full bg-gold-500 rounded-full" style={{ width: '75%' }}></div>
            </div>
            <div className="flex justify-between mt-2">
              <p className="text-sm">Physical Gold</p>
              <p className="text-sm font-medium">75%</p>
            </div>
          </div>
          <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-lg">
            <div className="h-4 w-full bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
              <div className="h-full bg-blue-500 rounded-full" style={{ width: '15%' }}></div>
            </div>
            <div className="flex justify-between mt-2">
              <p className="text-sm">Gold ETFs</p>
              <p className="text-sm font-medium">15%</p>
            </div>
          </div>
          <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-lg">
            <div className="h-4 w-full bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
              <div className="h-full bg-purple-500 rounded-full" style={{ width: '10%' }}></div>
            </div>
            <div className="flex justify-between mt-2">
              <p className="text-sm">Gold Mining Stocks</p>
              <p className="text-sm font-medium">10%</p>
            </div>
          </div>
        </div>
    </Card>
    </div>
  );
}
