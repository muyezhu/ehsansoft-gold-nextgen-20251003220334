'use client';

import { useState, useEffect, useMemo } from 'react';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  BarChartDynamic, 
  ResponsiveContainer, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend 
} from '@/lib/dynamic-components';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { 
  HelpCircle, 
  Users, 
  UserCheck, 
  UserPlus, 
  UserMinus, 
  Clock,
  BarChart
} from 'lucide-react';
import { Button } from '@/components/ui/button';

interface UserMetric {
  label: string;
  value: number;
  change: number;
  description: string;
  icon: React.ReactNode;
}

interface ChartDataPoint {
  date: string;
  value: number;
  [key: string]: string | number;
}

interface UserActivityMetricsProps {
  className?: string;
  timeframe: string;
}

export function UserActivityMetrics({ className, timeframe }: UserActivityMetricsProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('retention');
  const [userMetrics, setUserMetrics] = useState<UserMetric[]>([
    {
      label: 'Retention Rate',
      value: 0,
      change: 0,
      description: 'Percentage of users retained after 30 days',
      icon: <UserCheck className="h-4 w-4" />
    },
    {
      label: 'Churn Rate',
      value: 0,
      change: 0,
      description: 'Percentage of users lost in the past 30 days',
      icon: <UserMinus className="h-4 w-4" />
    },
    {
      label: 'Avg. Session Time',
      value: 0,
      change: 0,
      description: 'Average time users spend on the platform',
      icon: <Clock className="h-4 w-4" />
    },
    {
      label: 'Engagement Score',
      value: 0,
      change: 0,
      description: 'Composite score of user activity and interaction',
      icon: <BarChart className="h-4 w-4" />
    }
  ]);
  
  const [retentionData, setRetentionData] = useState<ChartDataPoint[]>([]);
  const [sessionData, setSessionData] = useState<ChartDataPoint[]>([]);
  const [engagementData, setEngagementData] = useState<ChartDataPoint[]>([]);
  
  // Load mock data
  useEffect(() => {
    setIsLoading(true);
    
    // Simulate API call
    setTimeout(() => {
      // Generate retention data
      const retention = Array.from({ length: 12 }).map((_, i) => {
        const month = new Date();
        month.setMonth(month.getMonth() - 11 + i);
        const monthName = month.toLocaleString('default', { month: 'short' });
        
        return {
          date: monthName,
          value: 75 + Math.floor(Math.random() * 15),
          new: 25 + Math.floor(Math.random() * 10),
        };
      });
      
      // Generate session data
      const session = Array.from({ length: 12 }).map((_, i) => {
        const month = new Date();
        month.setMonth(month.getMonth() - 11 + i);
        const monthName = month.toLocaleString('default', { month: 'short' });
        
        return {
          date: monthName,
          value: 10 + Math.floor(Math.random() * 15),
          mobile: 6 + Math.floor(Math.random() * 6),
          desktop: 12 + Math.floor(Math.random() * 8),
        };
      });
      
      // Generate engagement data
      const engagement = Array.from({ length: 12 }).map((_, i) => {
        const month = new Date();
        month.setMonth(month.getMonth() - 11 + i);
        const monthName = month.toLocaleString('default', { month: 'short' });
        
        return {
          date: monthName,
          value: 60 + Math.floor(Math.random() * 30),
          posts: 30 + Math.floor(Math.random() * 30),
          likes: 50 + Math.floor(Math.random() * 40),
          comments: 20 + Math.floor(Math.random() * 20),
        };
      });
      
      // Update metrics
      setUserMetrics([
        {
          label: 'Retention Rate',
          value: 82.5,
          change: 3.2,
          description: 'Percentage of users retained after 30 days',
          icon: <UserCheck className="h-4 w-4" />
        },
        {
          label: 'Churn Rate',
          value: 17.5,
          change: -3.2,
          description: 'Percentage of users lost in the past 30 days',
          icon: <UserMinus className="h-4 w-4" />
        },
        {
          label: 'Avg. Session Time',
          value: 14.2,
          change: 1.8,
          description: 'Average time users spend on the platform (minutes)',
          icon: <Clock className="h-4 w-4" />
        },
        {
          label: 'Engagement Score',
          value: 76,
          change: 5.4,
          description: 'Composite score of user activity and interaction',
          icon: <BarChart className="h-4 w-4" />
        }
      ]);
      
      setRetentionData(retention);
      setSessionData(session);
      setEngagementData(engagement);
      setIsLoading(false);
    }, 1000);
  }, [timeframe]);
  
  // Format numbers with proper units
  const formatMetricValue = (metric: UserMetric) => {
    if (metric.label === 'Avg. Session Time') {
      return `${metric.value} min`;
    } else if (metric.label === 'Retention Rate' || metric.label === 'Churn Rate') {
      return `${metric.value}%`;
    } else {
      return metric.value.toString();
    }
  };
  
  // Get current chart data based on selected tab
  const currentChartData = useMemo(() => {
    switch(activeTab) {
      case 'retention': return retentionData;
      case 'session': return sessionData;
      case 'engagement': return engagementData;
      default: return retentionData;
    }
  }, [activeTab, retentionData, sessionData, engagementData]);
  
  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>User Activity Metrics</CardTitle>
            <CardDescription>Detailed user behavior and engagement analytics</CardDescription>
          </div>
          <Button variant="ghost" size="icon">
            <HelpCircle className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Metrics Summary */}
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          {userMetrics.map((metric, index) => (
            <Card key={index} className="p-4">
              {isLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-8 w-24" />
                  <Skeleton className="h-4 w-40" />
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-muted-foreground">{metric.label}</p>
                    {metric.icon}
                  </div>
                  <p className="text-2xl font-bold">
                    {formatMetricValue(metric)}
                  </p>
                  <div className="flex items-center justify-between">
                    <Badge className={metric.change > 0 ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}>
                      {metric.change > 0 ? '+' : ''}{metric.change}%
                    </Badge>
                    <span className="text-xs text-muted-foreground">{metric.description}</span>
                  </div>
                </div>
              )}
            </Card>
          ))}
        </div>
        
        {/* Chart Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="retention">Retention</TabsTrigger>
            <TabsTrigger value="session">Session Time</TabsTrigger>
            <TabsTrigger value="engagement">Engagement</TabsTrigger>
          </TabsList>
          
          <TabsContent value="retention" className="pt-4">
            <div className="h-[300px] w-full">
              {isLoading ? (
                <Skeleton className="h-full w-full" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChartDynamic data={retentionData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="date" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip 
                      formatter={(value: number) => [`${value}%`, 'Rate']}
                    />
                    <Legend />
                    <Bar name="Retention Rate" dataKey="value" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                    <Bar name="New Users" dataKey="new" fill="#22c55e" radius={[4, 4, 0, 0]} />
                  </BarChartDynamic>
                </ResponsiveContainer>
              )}
            </div>
          </TabsContent>
          
          <TabsContent value="session" className="pt-4">
            <div className="h-[300px] w-full">
              {isLoading ? (
                <Skeleton className="h-full w-full" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChartDynamic data={sessionData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip 
                      formatter={(value: number) => [`${value} min`, 'Time']}
                    />
                    <Legend />
                    <Bar name="Overall" dataKey="value" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                    <Bar name="Mobile" dataKey="mobile" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                    <Bar name="Desktop" dataKey="desktop" fill="#7c3aed" radius={[4, 4, 0, 0]} />
                  </BarChartDynamic>
                </ResponsiveContainer>
              )}
            </div>
          </TabsContent>
          
          <TabsContent value="engagement" className="pt-4">
            <div className="h-[300px] w-full">
              {isLoading ? (
                <Skeleton className="h-full w-full" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChartDynamic data={engagementData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip 
                      formatter={(value: number) => [`${value}`, 'Score']}
                    />
                    <Legend />
                    <Bar name="Engagement Score" dataKey="value" fill="#ec4899" radius={[4, 4, 0, 0]} />
                    <Bar name="Posts" dataKey="posts" fill="#14b8a6" radius={[4, 4, 0, 0]} />
                    <Bar name="Likes" dataKey="likes" fill="#f97316" radius={[4, 4, 0, 0]} />
                    <Bar name="Comments" dataKey="comments" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                  </BarChartDynamic>
                </ResponsiveContainer>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
      
      <CardFooter className="border-t pt-4 text-xs text-muted-foreground">
        Data updated on {new Date().toLocaleDateString()}. All metrics are calculated based on user activity.
      </CardFooter>
    </Card>
  );
} 