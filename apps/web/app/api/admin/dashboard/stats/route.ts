import { NextResponse } from 'next/server';
import { validateAdminAccess } from '@/lib/api/admin-auth';

// GET /api/admin/dashboard/stats - Retrieve admin dashboard statistics
export async function GET() {
  try {
    // Check admin authentication
    const authResponse = await validateAdminAccess();
    if (authResponse) return authResponse;
    
    // In a real application, these stats would be fetched from various services
    // For demo purposes, we're using static data
    const dashboardStats = {
      totalUsers: 12843,
      activeUsers: 3271,
      totalOrders: 29457,
      pendingKyc: 48,
      revenueToday: 875432000, // in IRR
      systemAlerts: 2,
      recentRegistrations: 127, // last 24 hours
      completedOrdersToday: 342,
      pendingOrdersCount: 53,
      activeTraders: 487, // users who traded in the last 24 hours
      averageOrderSize: 12500000, // in IRR
      systemStatus: {
        api: 'healthy',
        database: 'healthy',
        paymentGateway: 'healthy',
        tradingEngine: 'healthy'
      }
    };

    return NextResponse.json(dashboardStats);
  } catch (error) {
    console.error('Error fetching admin dashboard stats:', error);
    return NextResponse.json(
      { error: 'Failed to fetch dashboard statistics' },
      { status: 500 }
    );
  }
} 