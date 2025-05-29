import { Card } from '@/packages/ui/card';
import { Heading } from '@/packages/ui/heading';
import { Input } from '@/packages/ui/input';
import { Button } from '@/packages/ui/button';
import { Slider } from '@/packages/ui/slider';
import { Switch } from '@/packages/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/packages/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/packages/ui/select';
import { useState } from 'react';

        export default function CustomerAutomaticBuysell() {
  const [strategy, setStrategy] = useState<string>('grid');
  const [isActive, setIsActive] = useState<boolean>(false);
  const [settings, setSettings] = useState({
    budget: '1000',
    minPrice: '1900',
    maxPrice: '2100',
    gridLevels: '5',
    stopLoss: '1850',
    takeProfit: '2150',
    riskLevel: 50
  });
  
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
            const { name, value } = e.target;
    setSettings(prev => ({ ...prev, [name]: value }));
  };
  
  const handleSliderChange = (value: number[]) => {
    if (value[0] !== undefined) {
      setSettings(prev => ({ ...prev, riskLevel: value[0] }));
    }
  };
  
  const handleStrategyChange = (value: string) => {
    setStrategy(value);
  };
  
  const handleToggleActive = () => {
    setIsActive(prev => !prev);
  };
  
  const performanceData = [
    { period: 'Last 24h', profit: '+$12.43', trades: 4, winRate: '75%' },
    { period: 'Last Week', profit: '+$87.26', trades: 16, winRate: '81%' },
    { period: 'Last Month', profit: '+$342.18', trades: 64, winRate: '70%' },
  ];

          return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-4">
      {/* Strategy Configuration */}
      <Card className="md:col-span-8 p-6">
        <div className="flex justify-between items-center mb-6">
          <Heading size="lg">Automatic Trading</Heading>
          <div className="flex items-center gap-3">
            <span className={isActive ? "text-green-500" : "text-slate-500"}>
              {isActive ? "Active" : "Inactive"}
            </span>
            <Switch 
              checked={isActive} 
              onCheckedChange={handleToggleActive} 
            />
          </div>
        </div>
        
        <Tabs defaultValue="strategy" className="mt-4">
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="strategy">Strategy</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
          </TabsList>
          
          <TabsContent value="strategy">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Trading Strategy</label>
                <Select value={strategy} onValueChange={handleStrategyChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a strategy" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="grid">Grid Trading</SelectItem>
                    <SelectItem value="dca">Dollar Cost Averaging</SelectItem>
                    <SelectItem value="trend">Trend Following</SelectItem>
                    <SelectItem value="reversion">Mean Reversion</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="budget" className="block text-sm font-medium mb-1">Trading Budget (USD)</label>
                  <Input 
                    id="budget" 
                    name="budget" 
                    value={settings.budget} 
                    onChange={handleInputChange} 
                  />
                </div>
                <div>
                  <label htmlFor="gridLevels" className="block text-sm font-medium mb-1">Grid Levels</label>
                  <Input 
                    id="gridLevels" 
                    name="gridLevels" 
                    value={settings.gridLevels} 
                    onChange={handleInputChange} 
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="minPrice" className="block text-sm font-medium mb-1">Min Price (USD)</label>
                  <Input 
                    id="minPrice" 
                    name="minPrice" 
                    value={settings.minPrice} 
                    onChange={handleInputChange} 
                  />
                </div>
                <div>
                  <label htmlFor="maxPrice" className="block text-sm font-medium mb-1">Max Price (USD)</label>
                  <Input 
                    id="maxPrice" 
                    name="maxPrice" 
                    value={settings.maxPrice} 
                    onChange={handleInputChange} 
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="stopLoss" className="block text-sm font-medium mb-1">Stop Loss (USD)</label>
                  <Input 
                    id="stopLoss" 
                    name="stopLoss" 
                    value={settings.stopLoss} 
                    onChange={handleInputChange} 
                  />
                </div>
                <div>
                  <label htmlFor="takeProfit" className="block text-sm font-medium mb-1">Take Profit (USD)</label>
                  <Input 
                    id="takeProfit" 
                    name="takeProfit" 
                    value={settings.takeProfit} 
                    onChange={handleInputChange} 
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Risk Level</label>
                <div className="px-2">
                  <Slider 
                    defaultValue={[50]} 
                    max={100} 
                    step={1} 
                    value={[settings.riskLevel]}
                    onValueChange={handleSliderChange}
                  />
                  <div className="flex justify-between mt-1 text-xs text-slate-500">
                    <span>Conservative</span>
                    <span>Balanced</span>
                    <span>Aggressive</span>
                  </div>
                </div>
              </div>
              
              <Button className="mt-4 w-full" variant="gold">
                {isActive ? "Update Strategy" : "Activate Strategy"}
              </Button>
            </div>
          </TabsContent>
          
          <TabsContent value="settings">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Email Notifications</p>
                  <p className="text-sm text-slate-500">Receive trade notifications via email</p>
                </div>
                <Switch defaultChecked />
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">SMS Alerts</p>
                  <p className="text-sm text-slate-500">Get SMS for important trading events</p>
                </div>
                <Switch />
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Auto Reinvest Profits</p>
                  <p className="text-sm text-slate-500">Automatically reinvest realized profits</p>
                </div>
                <Switch defaultChecked />
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Trading Hours</p>
                  <p className="text-sm text-slate-500">Limit trading to specific hours</p>
                </div>
                <Switch />
              </div>
              
              <div className="pt-4 border-t mt-4">
                <Button variant="destructive" className="w-full">Reset All Settings</Button>
              </div>
            </div>
          </TabsContent>
          
          <TabsContent value="history">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 font-medium">Date</th>
                    <th className="text-left py-2 font-medium">Type</th>
                    <th className="text-left py-2 font-medium">Amount</th>
                    <th className="text-left py-2 font-medium">Price</th>
                    <th className="text-right py-2 font-medium">Profit/Loss</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b">
                    <td className="py-3 text-sm">2023-04-18 09:24</td>
                    <td className="py-3 text-sm text-green-500">BUY</td>
                    <td className="py-3 text-sm">0.05 oz</td>
                    <td className="py-3 text-sm">$1,982.34</td>
                    <td className="py-3 text-sm text-right text-green-500">+$4.56</td>
                  </tr>
                  <tr className="border-b">
                    <td className="py-3 text-sm">2023-04-17 14:52</td>
                    <td className="py-3 text-sm text-red-500">SELL</td>
                    <td className="py-3 text-sm">0.03 oz</td>
                    <td className="py-3 text-sm">$1,987.21</td>
                    <td className="py-3 text-sm text-right text-red-500">-$1.23</td>
                  </tr>
                  <tr className="border-b">
                    <td className="py-3 text-sm">2023-04-16 11:15</td>
                    <td className="py-3 text-sm text-green-500">BUY</td>
                    <td className="py-3 text-sm">0.08 oz</td>
                    <td className="py-3 text-sm">$1,979.67</td>
                    <td className="py-3 text-sm text-right text-green-500">+$7.84</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </TabsContent>
        </Tabs>
      </Card>
      
      {/* Performance Metrics */}
      <Card className="md:col-span-4 p-6">
        <Heading size="md" className="mb-4">Performance Metrics</Heading>
        
        <div className="space-y-6">
          <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-lg">
            <p className="text-sm text-slate-500 dark:text-slate-400">Active Since</p>
            <p className="text-lg font-semibold">14 Days</p>
          </div>
          
          <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
            <p className="text-sm text-slate-500 dark:text-slate-400">Total Profit</p>
            <p className="text-2xl font-bold text-green-600 dark:text-green-400">+$342.18</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">+4.28% ROI</p>
          </div>
          
          <div className="space-y-2">
            {performanceData.map((item, index) => (
              <div key={index} className="flex justify-between py-2 border-b last:border-b-0">
                <span className="text-sm">{item.period}</span>
                <span className="text-sm font-medium text-green-600">{item.profit}</span>
              </div>
            ))}
          </div>
          
          <div className="grid grid-cols-2 gap-4 mt-4">
            <div className="text-center">
              <p className="text-sm text-slate-500">Win Rate</p>
              <p className="text-xl font-semibold">74%</p>
            </div>
            <div className="text-center">
              <p className="text-sm text-slate-500">Total Trades</p>
              <p className="text-xl font-semibold">84</p>
            </div>
  </div>

          <div className="pt-4">
            <Button variant="outline" className="w-full">Download Report</Button>
          </div>
        </div>
            </Card>
    </div>
          );
        }
