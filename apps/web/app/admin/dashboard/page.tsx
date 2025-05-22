"use client";

import { useState, useEffect, useMemo } from 'react';
import { Metadata } from 'next';
import { TradingControlCard } from '@/components/admin/TradingControlCard';
import { TradingAuditLogCard } from '@/components/admin/TradingAuditLogCard';
import { Responsive, WidthProvider } from 'react-grid-layout';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { LineChart, BarChart, Users, DollarSign, AlertTriangle, ShieldAlert, Activity } from 'lucide-react';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';
import { AnalyticsWidget } from '@/components/admin/widgets/AnalyticsWidget';

const ResponsiveGridLayout = WidthProvider(Responsive);

export const metadata: Metadata = {
  title: 'Admin Dashboard | MelliGold',
  description: 'Admin control panel for MelliGold platform',
};

export default function AdminDashboardPage() {
  const { toast } = useToast();
  const [mounted, setMounted] = useState(false);
  const [layouts, setLayouts] = useState(getInitialLayouts());
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);

  // Statistics state
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    totalOrders: 0,
    pendingKyc: 0,
    revenueToday: 0,
    activeAlerts: 0
  });

  // Load layouts from server or localStorage
  useEffect(() => {
    setMounted(true);
    
    // First try to load from server
    fetchDashboardSettings();
    
    // Also fetch dashboard stats
    fetchDashboardStats();
  }, []);

  const fetchDashboardSettings = async () => {
    try {
      setLoading(true);
      
      const response = await fetch('/api/admin/dashboard/settings');
      const data = await response.json();
      
      if (data.widgetsConfig) {
        try {
          // If server returns settings, use them
          const serverLayouts = typeof data.widgetsConfig === 'string' 
            ? JSON.parse(data.widgetsConfig) 
            : data.widgetsConfig;
          
          setLayouts(serverLayouts);
        } catch (e) {
          console.error('Error parsing server layouts:', e);
          
          // Fallback to localStorage if server parsing fails
          const savedLocalLayouts = localStorage.getItem('adminDashboardLayouts');
          if (savedLocalLayouts) {
            try {
              setLayouts(JSON.parse(savedLocalLayouts));
            } catch (e) {
              console.error('Failed to parse localStorage layouts', e);
            }
          }
        }
      } else {
        // If no server settings, try localStorage
        const savedLocalLayouts = localStorage.getItem('adminDashboardLayouts');
        if (savedLocalLayouts) {
          try {
            setLayouts(JSON.parse(savedLocalLayouts));
          } catch (e) {
            console.error('Failed to parse localStorage layouts', e);
          }
        }
      }
    } catch (error) {
      console.error('Error fetching dashboard settings:', error);
      
      // Fallback to localStorage if server fetch fails
      const savedLocalLayouts = localStorage.getItem('adminDashboardLayouts');
      if (savedLocalLayouts) {
        try {
          setLayouts(JSON.parse(savedLocalLayouts));
        } catch (e) {
          console.error('Failed to parse localStorage layouts', e);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchDashboardStats = async () => {
    try {
      setLoading(true);
      // Use the API endpoint we created instead of mock data
      const response = await fetch('/api/admin/dashboard/stats');
      
      if (!response.ok) {
        throw new Error(`API request failed with status ${response.status}`);
      }
      
      const data = await response.json();
      
      // Update stats with the data from API
      setStats({
        totalUsers: data.totalUsers || 0,
        activeUsers: data.activeUsers || 0,
        totalOrders: data.totalOrders || 0,
        pendingKyc: data.pendingKyc || 0,
        revenueToday: data.revenueToday || 0,
        activeAlerts: data.systemAlerts || 0
      });
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      toast({
        title: "Error",
        description: "Failed to load dashboard statistics",
        variant: "destructive"
      });
      
      // Set default values in case of error
      setStats({
        totalUsers: 0,
        activeUsers: 0,
        totalOrders: 0,
        pendingKyc: 0,
        revenueToday: 0,
        activeAlerts: 0
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLayoutChange = (currentLayout: any, allLayouts: any) => {
    if (!mounted) return;
    setLayouts(allLayouts);
    localStorage.setItem('adminDashboardLayouts', JSON.stringify(allLayouts));
  };

  const handleSaveLayout = async () => {
    try {
      const response = await fetch('/api/admin/dashboard/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ widgetsConfig: layouts })
      });
      
      if (!response.ok) {
        throw new Error(`Server responded with ${response.status}`);
      }
      
      setIsEditing(false);
      toast({
        title: "Success",
        description: "Dashboard layout saved successfully",
      });
    } catch (error) {
      console.error('Error saving dashboard layout:', error);
      toast({
        title: "Error",
        description: "Failed to save dashboard layout to server, but it has been saved locally",
        variant: "destructive"
      });
    }
  };

  const resetLayout = () => {
    const defaultLayouts = getInitialLayouts();
    setLayouts(defaultLayouts);
    localStorage.removeItem('adminDashboardLayouts');
    
    // Also reset on server
    fetch('/api/admin/dashboard/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ widgetsConfig: defaultLayouts })
    }).catch(err => {
      console.error('Error resetting server layout:', err);
    });
    
    toast({
      title: "Reset",
      description: "Dashboard layout has been reset to default",
    });
  };

  // Widgets definitions
  const widgets = {
    tradingControl: (
      <div key="tradingControl" className="h-full">
        <TradingControlCard className="shadow-md h-full" />
      </div>
    ),
    userStats: (
      <div key="userStats" className="h-full">
        <Card className="h-full">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Users className="mr-2 h-5 w-5" />
              User Statistics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Total Users</span>
                <span className="font-medium">{stats.totalUsers.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Active Users (24h)</span>
                <span className="font-medium">{stats.activeUsers.toLocaleString()}</span>
              </div>
              <div className="h-[150px] mt-4 bg-muted/20 rounded-md flex items-center justify-center">
                <span className="text-muted-foreground text-sm">User Growth Chart</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    ),
    revenueStats: (
      <div key="revenueStats" className="h-full">
        <Card className="h-full">
          <CardHeader>
            <CardTitle className="flex items-center">
              <DollarSign className="mr-2 h-5 w-5" />
              Revenue Overview
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Today's Revenue</span>
                <span className="font-medium">{(stats.revenueToday / 10000).toLocaleString()} تومان</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Total Orders</span>
                <span className="font-medium">{stats.totalOrders.toLocaleString()}</span>
              </div>
              <div className="h-[150px] mt-4 bg-muted/20 rounded-md flex items-center justify-center">
                <span className="text-muted-foreground text-sm">Revenue Chart</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    ),
    analytics: (
      <div key="analytics" className="h-full">
        <AnalyticsWidget className="shadow-md h-full" />
      </div>
    ),
    systemAlerts: (
      <div key="systemAlerts" className="h-full">
        <Card className="h-full">
          <CardHeader>
            <CardTitle className="flex items-center">
              <AlertTriangle className="mr-2 h-5 w-5" />
              System Alerts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Active Alerts</span>
                <span className="font-medium text-amber-600">{stats.activeAlerts}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Pending KYC</span>
                <span className="font-medium">{stats.pendingKyc}</span>
              </div>
              <div className="mt-4 space-y-2">
                {stats.activeAlerts > 0 ? (
                  <>
                    <div className="p-2 bg-amber-50 border border-amber-200 rounded-md flex items-center">
                      <ShieldAlert className="h-4 w-4 text-amber-600 mr-2" />
                      <span className="text-sm">Price feed inconsistency detected</span>
                    </div>
                    <div className="p-2 bg-red-50 border border-red-200 rounded-md flex items-center">
                      <Activity className="h-4 w-4 text-red-600 mr-2" />
                      <span className="text-sm">High server load on API-3</span>
                    </div>
                  </>
                ) : (
                  <div className="p-2 bg-green-50 border border-green-200 rounded-md flex items-center">
                    <span className="text-sm text-green-600">All systems operational</span>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    ),
    auditLog: (
      <div key="auditLog" className="h-full">
        <TradingAuditLogCard className="shadow-md h-full" />
      </div>
    ),
  };

  if (!mounted || loading) return (
    <div className="container mx-auto p-6 flex justify-center items-center min-h-[400px]">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
    </div>
  );

  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Admin Dashboard</h1>
        <div className="space-x-2">
          {isEditing ? (
            <>
              <Button variant="outline" onClick={() => setIsEditing(false)}>
                Cancel
              </Button>
              <Button variant="outline" onClick={resetLayout}>
                Reset Layout
              </Button>
              <Button onClick={handleSaveLayout}>
                Save Layout
              </Button>
            </>
          ) : (
            <Button onClick={() => setIsEditing(true)}>
              Customize Dashboard
            </Button>
          )}
        </div>
      </div>
      
      <ResponsiveGridLayout
        className="layout"
        layouts={layouts}
        breakpoints={{ lg: 1200, md: 996, sm: 768, xs: 480 }}
        cols={{ lg: 12, md: 8, sm: 6, xs: 4 }}
        rowHeight={150}
        isDraggable={isEditing}
        isResizable={isEditing}
        onLayoutChange={handleLayoutChange}
        margin={[16, 16]}
      >
        {widgets.tradingControl}
        {widgets.userStats}
        {widgets.revenueStats}
        {widgets.analytics}
        {widgets.systemAlerts}
        {widgets.auditLog}
      </ResponsiveGridLayout>
    </div>
  );
}

function getInitialLayouts() {
  return {
    lg: [
      { i: 'tradingControl', x: 0, y: 0, w: 6, h: 2, minW: 4, minH: 2 },
      { i: 'userStats', x: 6, y: 0, w: 3, h: 2, minW: 2, minH: 2 },
      { i: 'revenueStats', x: 9, y: 0, w: 3, h: 2, minW: 2, minH: 2 },
      { i: 'analytics', x: 0, y: 2, w: 8, h: 3, minW: 4, minH: 2 },
      { i: 'systemAlerts', x: 8, y: 2, w: 4, h: 2, minW: 2, minH: 1 },
      { i: 'auditLog', x: 0, y: 5, w: 12, h: 2, minW: 4, minH: 1 },
    ],
    md: [
      { i: 'tradingControl', x: 0, y: 0, w: 5, h: 2, minW: 4, minH: 2 },
      { i: 'userStats', x: 5, y: 0, w: 3, h: 2, minW: 2, minH: 2 },
      { i: 'revenueStats', x: 0, y: 2, w: 4, h: 2, minW: 2, minH: 2 },
      { i: 'analytics', x: 0, y: 4, w: 8, h: 3, minW: 4, minH: 2 },
      { i: 'systemAlerts', x: 4, y: 2, w: 4, h: 2, minW: 2, minH: 1 },
      { i: 'auditLog', x: 0, y: 7, w: 8, h: 2, minW: 4, minH: 1 },
    ],
    sm: [
      { i: 'tradingControl', x: 0, y: 0, w: 6, h: 2, minW: 2, minH: 2 },
      { i: 'userStats', x: 0, y: 2, w: 3, h: 2, minW: 2, minH: 2 },
      { i: 'revenueStats', x: 3, y: 2, w: 3, h: 2, minW: 2, minH: 2 },
      { i: 'systemAlerts', x: 0, y: 4, w: 6, h: 2, minW: 2, minH: 1 },
      { i: 'auditLog', x: 0, y: 6, w: 6, h: 2, minW: 2, minH: 1 },
    ],
    xs: [
      { i: 'tradingControl', x: 0, y: 0, w: 4, h: 2, minW: 2, minH: 2 },
      { i: 'userStats', x: 0, y: 2, w: 4, h: 2, minW: 2, minH: 2 },
      { i: 'revenueStats', x: 0, y: 4, w: 4, h: 2, minW: 2, minH: 2 },
      { i: 'systemAlerts', x: 0, y: 6, w: 4, h: 2, minW: 2, minH: 1 },
      { i: 'auditLog', x: 0, y: 8, w: 4, h: 2, minW: 2, minH: 1 },
    ]
  };
} 