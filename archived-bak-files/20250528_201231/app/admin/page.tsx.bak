"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  UsersIcon, 
  Settings, 
  ShieldAlert, 
  LineChart, 
  FileText, 
  DollarSign, 
  Bell,
  Mail
} from 'lucide-react';
import { TradingControlCard } from '@/components/admin/TradingControlCard';

export default function AdminPage() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    totalOrders: 0,
    pendingVerifications: 0,
    systemAlerts: 0
  });
  
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // In a real app, fetch this data from your API
    setLoading(true);
    // Simulate API call with timeout
    const timer = setTimeout(() => {
      setStats({
        totalUsers: 1245,
        activeUsers: 872,
        totalOrders: 568,
        pendingVerifications: 12,
        systemAlerts: 3
      });
      setLoading(false);
    }, 1000);
    
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="flex">
        {/* Sidebar would be in the layout.tsx */}
        <main className="flex-1 p-6">
          <div className="max-w-7xl mx-auto">
            <div className="flex justify-between items-center mb-6">
              <h1 className="text-2xl font-semibold text-gray-900">Admin Dashboard</h1>
              <div className="flex space-x-2">
                <Link 
                  href="/admin/settings" 
                  className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  <Settings className="w-4 h-4 mr-2" />
                  Settings
                </Link>
                <button 
                  className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  <Bell className="w-4 h-4 mr-2" />
                  Notifications
                  {stats.systemAlerts > 0 && (
                    <span className="ml-2 bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                      {stats.systemAlerts}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-500">Total Users</p>
                      <p className="text-2xl font-bold">{loading ? '...' : stats.totalUsers}</p>
                    </div>
                    <div className="p-2 bg-blue-100 rounded-full">
                      <UsersIcon className="h-6 w-6 text-blue-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-500">Active Users</p>
                      <p className="text-2xl font-bold">{loading ? '...' : stats.activeUsers}</p>
                    </div>
                    <div className="p-2 bg-green-100 rounded-full">
                      <UsersIcon className="h-6 w-6 text-green-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-500">Total Orders</p>
                      <p className="text-2xl font-bold">{loading ? '...' : stats.totalOrders}</p>
                    </div>
                    <div className="p-2 bg-purple-100 rounded-full">
                      <DollarSign className="h-6 w-6 text-purple-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-500">Pending KYC</p>
                      <p className="text-2xl font-bold">{loading ? '...' : stats.pendingVerifications}</p>
                    </div>
                    <div className="p-2 bg-amber-100 rounded-full">
                      <FileText className="h-6 w-6 text-amber-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Main Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Trading Control Card */}
              <div className="md:col-span-2">
                <TradingControlCard className="h-full" />
              </div>

              {/* Quick Actions */}
              <Card>
                <CardHeader>
                  <CardTitle>Quick Actions</CardTitle>
                  <CardDescription>Common administrative tasks</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Link href="/admin/users" className="flex items-center p-3 hover:bg-gray-50 rounded-lg transition-colors">
                    <UsersIcon className="h-5 w-5 text-blue-600 mr-3" />
                    <div>
                      <p className="font-medium text-gray-900">User Management</p>
                      <p className="text-sm text-gray-500">Manage users and permissions</p>
                    </div>
                  </Link>
                  
                  <Link href="/admin/orders" className="flex items-center p-3 hover:bg-gray-50 rounded-lg transition-colors">
                    <DollarSign className="h-5 w-5 text-green-600 mr-3" />
                    <div>
                      <p className="font-medium text-gray-900">Order Management</p>
                      <p className="text-sm text-gray-500">Review and process orders</p>
                    </div>
                  </Link>
                  
                  <Link href="/admin/analytics" className="flex items-center p-3 hover:bg-gray-50 rounded-lg transition-colors">
                    <LineChart className="h-5 w-5 text-purple-600 mr-3" />
                    <div>
                      <p className="font-medium text-gray-900">Analytics</p>
                      <p className="text-sm text-gray-500">View platform metrics</p>
                    </div>
                  </Link>
                  
                  <Link href="/admin/moderation" className="flex items-center p-3 hover:bg-gray-50 rounded-lg transition-colors">
                    <ShieldAlert className="h-5 w-5 text-amber-600 mr-3" />
                    <div>
                      <p className="font-medium text-gray-900">Content Moderation</p>
                      <p className="text-sm text-gray-500">Manage platform content</p>
                    </div>
                  </Link>
                  
                  <Link href="/admin/communications" className="flex items-center p-3 hover:bg-gray-50 rounded-lg transition-colors">
                    <Mail className="h-5 w-5 text-indigo-600 mr-3" />
                    <div>
                      <p className="font-medium text-gray-900">Communications</p>
                      <p className="text-sm text-gray-500">Manage emails and notifications</p>
                    </div>
                  </Link>
                </CardContent>
              </Card>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
} 