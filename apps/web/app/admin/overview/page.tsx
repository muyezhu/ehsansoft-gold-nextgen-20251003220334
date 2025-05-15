"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Users, 
  CreditCard, 
  AlertTriangle, 
  UserCheck, 
  Activity,
  DollarSign,
  FileX,
  ShieldAlert
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/use-toast';

// Interface for our dashboard stats
interface DashboardStats {
  totalUsers: number;
  activeUsers: number;
  totalOrders: number;
  pendingKyc: number;
  revenueToday: number;
  volumeLast24h: number;
  failedDeposits: number;
  systemAlerts: number;
}

export default function AdminOverviewPage() {
  const { toast } = useToast();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        const response = await fetch('/api/admin/dashboard/stats');
        
        if (!response.ok) {
          throw new Error(`Error fetching stats: ${response.status}`);
        }
        
        const data = await response.json();
        setStats(data);
      } catch (error) {
        console.error('Failed to fetch dashboard stats:', error);
        toast({
          title: 'Error',
          description: 'Failed to load dashboard statistics',
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
      }
    };
    
    fetchStats();
    
    // Refresh stats every 60 seconds
    const interval = setInterval(fetchStats, 60000);
    return () => clearInterval(interval);
  }, [toast]);
  
  // Helper function to format currency values
  const formatCurrency = (value: number) => {
    // Convert to Toman (divide by 10000 for Rial to Toman)
    return `${(value / 10000).toLocaleString()} تومان`;
  };
  
  // Helper function to format large numbers
  const formatNumber = (value: number) => {
    return value.toLocaleString();
  };
  
  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Admin Overview</h1>
        <div className="text-sm text-muted-foreground">
          {loading ? (
            <Skeleton className="h-5 w-40" />
          ) : (
            <span>Last updated: {new Date().toLocaleString()}</span>
          )}
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* Total Users Card */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-full" />
            ) : (
              <div className="text-2xl font-bold">
                {stats ? formatNumber(stats.totalUsers) : '0'}
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              {loading ? (
                <Skeleton className="h-4 w-3/4" />
              ) : (
                <span>Active: {stats ? formatNumber(stats.activeUsers) : '0'} (24h)</span>
              )}
            </p>
          </CardContent>
        </Card>
        
        {/* 24h Trading Volume */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">24h Trading Volume</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-full" />
            ) : (
              <div className="text-2xl font-bold">
                {stats ? formatCurrency(stats.volumeLast24h) : '0 تومان'}
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              {loading ? (
                <Skeleton className="h-4 w-3/4" />
              ) : (
                <span>Orders: {stats ? formatNumber(stats.totalOrders) : '0'}</span>
              )}
            </p>
          </CardContent>
        </Card>
        
        {/* Pending KYC */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Pending KYC</CardTitle>
            <UserCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-full" />
            ) : (
              <div className="text-2xl font-bold">
                {stats ? formatNumber(stats.pendingKyc) : '0'}
              </div>
            )}
            <p className={`text-xs mt-1 ${stats && stats.pendingKyc > 10 ? 'text-amber-500' : 'text-muted-foreground'}`}>
              {loading ? (
                <Skeleton className="h-4 w-3/4" />
              ) : (
                <span>
                  {stats && stats.pendingKyc > 10 
                    ? 'Requires attention'
                    : 'Within normal limits'}
                </span>
              )}
            </p>
          </CardContent>
        </Card>
        
        {/* Failed Deposits */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Failed Deposits (24h)</CardTitle>
            <FileX className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-full" />
            ) : (
              <div className="text-2xl font-bold">
                {stats ? formatNumber(stats.failedDeposits) : '0'}
              </div>
            )}
            <p className={`text-xs mt-1 ${stats && stats.failedDeposits > 5 ? 'text-red-500' : 'text-muted-foreground'}`}>
              {loading ? (
                <Skeleton className="h-4 w-3/4" />
              ) : (
                <span>
                  {stats && stats.failedDeposits > 5 
                    ? 'Above threshold - investigate'
                    : 'Within acceptable range'}
                </span>
              )}
            </p>
          </CardContent>
        </Card>
        
        {/* Additional cards for a second row */}
        {/* Revenue Today */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Revenue Today</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-full" />
            ) : (
              <div className="text-2xl font-bold">
                {stats ? formatCurrency(stats.revenueToday) : '0 تومان'}
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              {loading ? (
                <Skeleton className="h-4 w-3/4" />
              ) : (
                <span>From fees and services</span>
              )}
            </p>
          </CardContent>
        </Card>
        
        {/* System Alerts */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">System Alerts</CardTitle>
            <ShieldAlert className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-full" />
            ) : (
              <div className={`text-2xl font-bold ${stats && stats.systemAlerts > 0 ? 'text-red-500' : ''}`}>
                {stats ? formatNumber(stats.systemAlerts) : '0'}
              </div>
            )}
            <p className={`text-xs mt-1 ${stats && stats.systemAlerts > 0 ? 'text-red-500' : 'text-muted-foreground'}`}>
              {loading ? (
                <Skeleton className="h-4 w-3/4" />
              ) : (
                <span>
                  {stats && stats.systemAlerts > 0 
                    ? 'Active alerts - immediate action required'
                    : 'No active alerts'}
                </span>
              )}
            </p>
          </CardContent>
        </Card>
      </div>
      
      {/* Additional content can be added here - like charts or a recent activity log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Performance Metrics</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px] flex items-center justify-center bg-muted/20 rounded-md">
            <p className="text-muted-foreground">Chart visualization would go here</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 