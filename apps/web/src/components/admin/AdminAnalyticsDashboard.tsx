'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  TrendingUp, 
  TrendingDown, 
  Download, 
  Users, 
  CreditCard, 
  DollarSign, 
  Calendar, 
  BarChart2, 
  PieChart as PieChartIcon,
  Activity,
  RefreshCw
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/use-toast';

// Types for our data
interface MetricData {
  label: string;
  value: number;
  change: number;
  trend: 'up' | 'down' | 'neutral';
}

interface ChartData {
  date: string;
  value: number;
  [key: string]: any;
}

interface AnalyticsDashboardProps {
  className?: string;
}

// Timeframe options
const timeframeOptions = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
  { value: 'quarter', label: 'This Quarter' },
  { value: 'year', label: 'This Year' },
];

// Helper functions
function formatNumber(num: number): string {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M';
  } else if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K';
  }
  return num.toString();
}

function formatCurrency(num: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num);
}

function calculatePercentChange(current: number, previous: number): number {
  if (previous === 0) return 0;
  return ((current - previous) / previous) * 100;
}

function generateMockTimeSeriesData(days: number, baseValue: number, volatility: number): ChartData[] {
  const data: ChartData[] = [];
  const now = new Date();
  let currentValue = baseValue;
  
  for (let i = days; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    
    // Add some randomness to the value
    const change = baseValue * volatility * (Math.random() * 2 - 1);
    currentValue = Math.max(0, currentValue + change);
    
    data.push({
      date: date.toISOString().split('T')[0],
      value: Math.round(currentValue),
    });
  }
  
  return data;
}

// Generate mock data for asset allocation
const assetAllocationData = [
  { name: 'Gold (XAU)', value: 65 },
  { name: 'Silver (XAG)', value: 25 },
  { name: 'Cash (IRT)', value: 10 },
];

// Colors for pie chart
const COLORS = ['#FFBB28', '#A0A0A0', '#00C49F'];

// Add a helper function to generate CSV data
function generateCsvData(data: ChartData[], metricName: string): string {
  // Create CSV header
  let csv = `Date,${metricName}\n`;
  
  // Add data rows
  data.forEach(item => {
    csv += `${item.date},${item.value}\n`;
  });
  
  return csv;
}

// Helper function to download data as a file
function downloadCsv(csvData: string, fileName: string): void {
  const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', fileName);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function AdminAnalyticsDashboard({ className }: AnalyticsDashboardProps) {
  const [timeframe, setTimeframe] = useState('week');
  const [selectedMetric, setSelectedMetric] = useState('trading');
  const [isLoading, setIsLoading] = useState(true);
  
  // Mock data that would come from API in a real implementation
  const [tradingData, setTradingData] = useState<ChartData[]>([]);
  const [userData, setUserData] = useState<ChartData[]>([]);
  const [revenueData, setRevenueData] = useState<ChartData[]>([]);
  const [kycData, setKycData] = useState<ChartData[]>([]);
  
  const [summaryMetrics, setSummaryMetrics] = useState<MetricData[]>([
    { label: 'Trading Volume', value: 0, change: 0, trend: 'neutral' },
    { label: 'Active Users', value: 0, change: 0, trend: 'neutral' },
    { label: 'Revenue', value: 0, change: 0, trend: 'neutral' },
    { label: 'New Users', value: 0, change: 0, trend: 'neutral' },
  ]);
  
  const { toast } = useToast();
  const [isExporting, setIsExporting] = useState(false);
  
  // Generate mock data on component mount and timeframe change
  useEffect(() => {
    setIsLoading(true);
    
    // Simulate API call delay
    setTimeout(() => {
      // Generate different data based on timeframe
      let days = 7;
      switch (timeframe) {
        case 'today': days = 1; break;
        case 'yesterday': days = 2; break;
        case 'week': days = 7; break;
        case 'month': days = 30; break;
        case 'quarter': days = 90; break;
        case 'year': days = 365; break;
      }
      
      // Generate mock data
      const newTradingData = generateMockTimeSeriesData(days, 1500000, 0.05);
      const newUserData = generateMockTimeSeriesData(days, 5000, 0.02);
      const newRevenueData = generateMockTimeSeriesData(days, 75000, 0.03);
      const newKycData = generateMockTimeSeriesData(days, 500, 0.1);
      
      setTradingData(newTradingData);
      setUserData(newUserData);
      setRevenueData(newRevenueData);
      setKycData(newKycData);
      
      // Calculate summary metrics
      const lastTradingValue = newTradingData[newTradingData.length - 1].value;
      const prevTradingValue = newTradingData[0].value;
      const tradingChange = calculatePercentChange(lastTradingValue, prevTradingValue);
      
      const lastUserValue = newUserData[newUserData.length - 1].value;
      const prevUserValue = newUserData[0].value;
      const userChange = calculatePercentChange(lastUserValue, prevUserValue);
      
      const lastRevenueValue = newRevenueData[newRevenueData.length - 1].value;
      const prevRevenueValue = newRevenueData[0].value;
      const revenueChange = calculatePercentChange(lastRevenueValue, prevRevenueValue);
      
      const newUserCount = Math.round(newUserData.reduce((sum, item) => sum + (item.value * 0.1), 0));
      const newUserTrend = newUserCount > 100 ? 'up' : 'down';
      
      setSummaryMetrics([
        { 
          label: 'Trading Volume', 
          value: lastTradingValue, 
          change: tradingChange, 
          trend: tradingChange > 0 ? 'up' : tradingChange < 0 ? 'down' : 'neutral' 
        },
        { 
          label: 'Active Users', 
          value: lastUserValue, 
          change: userChange, 
          trend: userChange > 0 ? 'up' : userChange < 0 ? 'down' : 'neutral' 
        },
        { 
          label: 'Revenue', 
          value: lastRevenueValue, 
          change: revenueChange, 
          trend: revenueChange > 0 ? 'up' : revenueChange < 0 ? 'down' : 'neutral' 
        },
        { 
          label: 'New Users', 
          value: newUserCount, 
          change: 5.2, // Mock percentage change
          trend: newUserTrend 
        },
      ]);
      
      setIsLoading(false);
    }, 1000);
  }, [timeframe]);
  
  // Function to handle exporting data
  const handleExportData = async () => {
    try {
      setIsExporting(true);
      
      // Get the current timestamp for the filename
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      
      // Get the appropriate metric name based on the selected metric
      const metricName = 
        selectedMetric === 'trading' ? 'Trading Volume' :
        selectedMetric === 'users' ? 'Active Users' :
        selectedMetric === 'revenue' ? 'Revenue' : 'KYC Verifications';
      
      // Generate the CSV data
      const csvData = generateCsvData(currentChartData, metricName);
      
      // In a real implementation, this might call an API endpoint
      // that returns a file stream for more complex reports
      
      // Simulate a delay for processing
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Download the CSV file
      downloadCsv(csvData, `analytics-${selectedMetric}-${timeframe}-${timestamp}.csv`);
      
      toast({
        title: "Export successful",
        description: `${metricName} data has been exported successfully.`,
      });
      
    } catch (error) {
      console.error('Error exporting data:', error);
      toast({
        title: "Export failed",
        description: "There was an error exporting the analytics data.",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  };
  
  // Get current chart data based on selected metric
  const currentChartData = useMemo(() => {
    switch(selectedMetric) {
      case 'trading': return tradingData;
      case 'users': return userData;
      case 'revenue': return revenueData;
      case 'kyc': return kycData;
      default: return tradingData;
    }
  }, [selectedMetric, tradingData, userData, revenueData, kycData]);
  
  return (
    <div className={cn("space-y-6", className)}>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Analytics Dashboard</h2>
          <p className="text-muted-foreground">
            View key metrics and performance indicators
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          <Select
            value={timeframe}
            onValueChange={setTimeframe}
          >
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Select timeframe" />
            </SelectTrigger>
            <SelectContent>
              {timeframeOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <Button 
            variant="outline" 
            onClick={handleExportData}
            disabled={isExporting || isLoading}
          >
            {isExporting ? (
              <>
                <span className="animate-spin mr-2">⏳</span>
                Exporting...
              </>
            ) : (
              <>
                <Download className="h-4 w-4 mr-2" />
                Export
              </>
            )}
          </Button>
        </div>
      </div>
      
      {/* Summary Cards */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        {summaryMetrics.map((metric, index) => (
          <Card key={index} className="p-4">
            {isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-8 w-24" />
                <Skeleton className="h-4 w-40" />
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">{metric.label}</p>
                <p className="text-2xl font-bold">
                  {metric.label === 'Trading Volume' || metric.label === 'Revenue' 
                    ? formatCurrency(metric.value) 
                    : formatNumber(metric.value)}
                </p>
                <div className="flex items-center text-xs">
                  {metric.trend === 'up' ? (
                    <TrendingUp className="h-3 w-3 mr-1 text-green-500" />
                  ) : metric.trend === 'down' ? (
                    <TrendingDown className="h-3 w-3 mr-1 text-red-500" />
                  ) : (
                    <Activity className="h-3 w-3 mr-1 text-yellow-500" />
                  )}
                  <span className={
                    metric.trend === 'up' ? 'text-green-500' : 
                    metric.trend === 'down' ? 'text-red-500' : 
                    'text-yellow-500'
                  }>
                    {metric.change > 0 ? '+' : ''}{metric.change.toFixed(1)}%
                  </span>
                  <span className="ml-1 text-muted-foreground">vs. previous {timeframe}</span>
                </div>
              </div>
            )}
          </Card>
        ))}
      </div>
      
      {/* Main Charts */}
      <div className="grid gap-4 grid-cols-1 lg:grid-cols-3">
        {/* Main Metrics Chart */}
        <Card className="col-span-1 lg:col-span-2">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle>Performance Metrics</CardTitle>
              <Tabs value={selectedMetric} onValueChange={setSelectedMetric} className="w-full lg:w-auto">
                <TabsList className="grid grid-cols-4 w-full lg:w-auto">
                  <TabsTrigger value="trading">
                    <BarChart2 className="h-4 w-4 mr-1 hidden sm:block" />
                    Trading
                  </TabsTrigger>
                  <TabsTrigger value="users">
                    <Users className="h-4 w-4 mr-1 hidden sm:block" />
                    Users
                  </TabsTrigger>
                  <TabsTrigger value="revenue">
                    <DollarSign className="h-4 w-4 mr-1 hidden sm:block" />
                    Revenue
                  </TabsTrigger>
                  <TabsTrigger value="kyc">
                    <CreditCard className="h-4 w-4 mr-1 hidden sm:block" />
                    KYC
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
            <CardDescription>
              {selectedMetric === 'trading' && 'Total trading volume over time'}
              {selectedMetric === 'users' && 'Active users over time'}
              {selectedMetric === 'revenue' && 'Revenue generated over time'}
              {selectedMetric === 'kyc' && 'KYC verifications completed over time'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="w-full aspect-[4/3] sm:aspect-[16/9]">
                <Skeleton className="w-full h-full" />
              </div>
            ) : (
              <div className="w-full aspect-[4/3] sm:aspect-[16/9]">
                <ResponsiveContainer width="100%" height="100%">
                  {selectedMetric === 'users' || selectedMetric === 'kyc' ? (
                    <BarChart data={currentChartData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip
                        formatter={(value) => [
                          selectedMetric === 'revenue' ? formatCurrency(value as number) : formatNumber(value as number),
                          selectedMetric === 'trading' ? 'Trading Volume' :
                          selectedMetric === 'users' ? 'Active Users' :
                          selectedMetric === 'revenue' ? 'Revenue' :
                          'KYC Verifications'
                        ]}
                      />
                      <Bar
                        dataKey="value"
                        fill={
                          selectedMetric === 'trading' ? '#8884d8' :
                          selectedMetric === 'users' ? '#82ca9d' :
                          selectedMetric === 'revenue' ? '#ffc658' :
                          '#ff8042'
                        }
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  ) : (
                    <AreaChart data={currentChartData}>
                      <defs>
                        <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                          <stop
                            offset="5%"
                            stopColor={
                              selectedMetric === 'trading' ? '#8884d8' :
                              selectedMetric === 'revenue' ? '#ffc658' :
                              '#82ca9d'
                            }
                            stopOpacity={0.8}
                          />
                          <stop
                            offset="95%"
                            stopColor={
                              selectedMetric === 'trading' ? '#8884d8' :
                              selectedMetric === 'revenue' ? '#ffc658' :
                              '#82ca9d'
                            }
                            stopOpacity={0}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip
                        formatter={(value) => [
                          selectedMetric === 'revenue' ? formatCurrency(value as number) : formatNumber(value as number),
                          selectedMetric === 'trading' ? 'Trading Volume' :
                          selectedMetric === 'revenue' ? 'Revenue' :
                          'Value'
                        ]}
                      />
                      <Area
                        type="monotone"
                        dataKey="value"
                        stroke={
                          selectedMetric === 'trading' ? '#8884d8' :
                          selectedMetric === 'revenue' ? '#ffc658' :
                          '#82ca9d'
                        }
                        fillOpacity={1}
                        fill="url(#colorValue)"
                      />
                    </AreaChart>
                  )}
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
        
        {/* Asset Allocation */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Asset Allocation</CardTitle>
            <CardDescription>
              Distribution of user assets in the platform
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="w-full aspect-square max-w-xs mx-auto">
                <Skeleton className="w-full h-full rounded-full" />
              </div>
            ) : (
              <div className="w-full aspect-square max-w-xs mx-auto">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={assetAllocationData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      fill="#8884d8"
                      paddingAngle={5}
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {assetAllocationData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => [`${value}%`, 'Allocation']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
            
            <div className="mt-4 space-y-1">
              {assetAllocationData.map((entry, index) => (
                <div key={index} className="flex items-center justify-between text-sm">
                  <div className="flex items-center">
                    <div
                      className="w-3 h-3 rounded-full mr-2"
                      style={{ backgroundColor: COLORS[index % COLORS.length] }}
                    />
                    <span>{entry.name}</span>
                  </div>
                  <span className="font-medium">{entry.value}%</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Additional Metrics */}
      <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
        {/* User Growth */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>User Growth</CardTitle>
            <CardDescription>
              New user registrations over time
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="w-full aspect-[3/2]">
                <Skeleton className="w-full h-full" />
              </div>
            ) : (
              <div className="w-full aspect-[3/2]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={userData.map(d => ({ ...d, newUsers: Math.round(d.value * 0.1) }))}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip
                      formatter={(value) => [formatNumber(value as number), 'New Users']}
                    />
                    <Line
                      type="monotone"
                      dataKey="newUsers"
                      stroke="#ff7300"
                      activeDot={{ r: 8 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
        
        {/* Transaction Success Rate */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Transaction Success Rate</CardTitle>
            <CardDescription>
              Percentage of successful transactions
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="w-full aspect-[3/2]">
                <Skeleton className="w-full h-full" />
              </div>
            ) : (
              <div className="w-full aspect-[3/2]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={tradingData.map(d => ({
                      ...d,
                      successRate: 92 + (Math.random() * 6)
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="date" />
                    <YAxis domain={[90, 100]} />
                    <Tooltip
                      formatter={(value) => [`${value.toFixed(2)}%`, 'Success Rate']}
                    />
                    <Line
                      type="monotone"
                      dataKey="successRate"
                      stroke="#4CAF50"
                      activeDot={{ r: 8 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 