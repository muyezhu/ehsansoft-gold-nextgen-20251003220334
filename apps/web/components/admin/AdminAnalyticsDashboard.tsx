'use client';

import React, { useState, useEffect, useMemo } from 'react';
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
  RefreshCw,
  FileSpreadsheet,
  FilePdf
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import {
  LineChartDynamic,
  AreaChartDynamic,
  BarChartDynamic,
  PieChartDynamic,
  Line,
  Area,
  Bar,
  Pie,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell
} from '@/lib/dynamic-components';
import { DateRange } from 'react-day-picker';
import { UserActivityMetrics } from './UserActivityMetrics';
import { AnalyticsDateRangePicker } from './AnalyticsDateRangePicker';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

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
  [key: string]: string | number;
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

export function AdminAnalyticsDashboard({ className }: AnalyticsDashboardProps) {
  const [timeframe, setTimeframe] = useState('week');
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [selectedMetric, setSelectedMetric] = useState('trading');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  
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
  
  // Handle timeframe change
  const handleTimeframeChange = (value: string) => {
    setTimeframe(value);
    // Reset date range if not custom
    if (value !== 'custom') {
      setDateRange(undefined);
    }
  };
  
  // Handle date range change
  const handleDateRangeChange = (range: DateRange | undefined) => {
    setDateRange(range);
    if (range?.from && range?.to) {
      setTimeframe('custom');
      fetchDataForDateRange(range.from, range.to);
    }
  };
  
  // Fetch data for custom date range
  const fetchDataForDateRange = (startDate: Date, endDate: Date) => {
    setIsLoading(true);
    
    // Calculate days between dates
    const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    // Generate mock data
    setTimeout(() => {
      const newTradingData = generateMockTimeSeriesData(diffDays, 1500000, 0.05);
      const newUserData = generateMockTimeSeriesData(diffDays, 5000, 0.02);
      const newRevenueData = generateMockTimeSeriesData(diffDays, 75000, 0.03);
      const newKycData = generateMockTimeSeriesData(diffDays, 500, 0.1);
      
      setTradingData(newTradingData);
      setUserData(newUserData);
      setRevenueData(newRevenueData);
      setKycData(newKycData);
      
      updateSummaryMetrics(newTradingData, newUserData, newRevenueData);
      
      setIsLoading(false);
    }, 1000);
  };
  
  // Generate mock data on component mount and timeframe change
  useEffect(() => {
    if (timeframe === 'custom' && dateRange?.from && dateRange?.to) {
      // Custom date range is already being handled
      return;
    }
    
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
      
      updateSummaryMetrics(newTradingData, newUserData, newRevenueData);
      
      setIsLoading(false);
    }, 1000);
  }, [timeframe]);
  
  // Update summary metrics based on data
  const updateSummaryMetrics = (
    tradingData: ChartData[], 
    userData: ChartData[], 
    revenueData: ChartData[]
  ) => {
    const lastTradingValue = tradingData[tradingData.length - 1].value;
    const prevTradingValue = tradingData[0].value;
    const tradingChange = calculatePercentChange(lastTradingValue, prevTradingValue);
    
    const lastUserValue = userData[userData.length - 1].value;
    const prevUserValue = userData[0].value;
    const userChange = calculatePercentChange(lastUserValue, prevUserValue);
    
    const lastRevenueValue = revenueData[revenueData.length - 1].value;
    const prevRevenueValue = revenueData[0].value;
    const revenueChange = calculatePercentChange(lastRevenueValue, prevRevenueValue);
    
    const newUserCount = Math.round(userData.reduce((sum, item) => sum + (item.value * 0.1), 0));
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
  };
  
  // Function to handle refreshing data
  const handleRefreshData = () => {
    setIsRefreshing(true);
    
    // Simulate API call
    setTimeout(() => {
      if (timeframe === 'custom' && dateRange?.from && dateRange?.to) {
        fetchDataForDateRange(dateRange.from, dateRange.to);
      } else {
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
        
        updateSummaryMetrics(newTradingData, newUserData, newRevenueData);
      }
      
      setIsRefreshing(false);
    }, 1000);
  };
  
  // Function to handle exporting data
  const handleExportData = (format: 'csv' | 'excel' | 'pdf') => {
    // In a real implementation, this would generate the file in the specified format
    console.log(`Exporting analytics data as ${format}...`);
    
    // Mock implementation - in a real app, this would generate and download a file
    alert(`Analytics data export as ${format} started. The file will be downloaded shortly.`);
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
        
        <div className="flex flex-wrap items-center gap-2">
          <AnalyticsDateRangePicker
            timeframe={timeframe}
            onTimeframeChange={handleTimeframeChange}
            dateRange={dateRange}
            onDateRangeChange={handleDateRangeChange}
          />
          
          <Button 
            variant="outline" 
            onClick={handleRefreshData}
            disabled={isRefreshing}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleExportData('csv')}>
                <FileSpreadsheet className="h-4 w-4 mr-2" />
                Export as CSV
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleExportData('excel')}>
                <FileSpreadsheet className="h-4 w-4 mr-2" />
                Export as Excel
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleExportData('pdf')}>
                <FilePdf className="h-4 w-4 mr-2" />
                Export as PDF
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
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
                  <span className="ml-1 text-muted-foreground">vs. previous period</span>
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
                    <BarChartDynamic data={currentChartData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip
                        formatter={(value: number) => [
                          selectedMetric === 'revenue' ? formatCurrency(value) : formatNumber(value),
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
                    </BarChartDynamic>
                  ) : (
                    <AreaChartDynamic data={currentChartData}>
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
                        formatter={(value: number) => [
                          selectedMetric === 'revenue' ? formatCurrency(value) : formatNumber(value),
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
                    </AreaChartDynamic>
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
                  <PieChartDynamic>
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
                      formatter={(value: number) => [`${value}%`, 'Allocation']}
                    />
                  </PieChartDynamic>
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
      
      {/* User Activity Metrics */}
      <UserActivityMetrics timeframe={timeframe} />
      
      {/* Transaction Success Rate */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle>Transaction Success Rate</CardTitle>
          <CardDescription>
            Percentage of successful transactions over time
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
                <LineChartDynamic
                  data={tradingData.map(d => ({
                    ...d,
                    successRate: 92 + (Math.random() * 6)
                  }))}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" />
                  <YAxis domain={[90, 100]} />
                  <Tooltip
                    formatter={(value: number) => [`${value.toFixed(2)}%`, 'Success Rate']}
                  />
                  <Line
                    type="monotone"
                    dataKey="successRate"
                    stroke="#4CAF50"
                    activeDot={{ r: 8 }}
                  />
                </LineChartDynamic>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>
      
      <div className="text-xs text-muted-foreground text-center pt-4 border-t">
        Data refreshed on {new Date().toLocaleString()}. Analytics are based on system activity.
      </div>
    </div>
  );
} 