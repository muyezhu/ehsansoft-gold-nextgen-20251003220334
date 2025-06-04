import { NextResponse } from 'next/server';
import { validateAdminAccess } from '@/lib/api/admin-auth';
import prisma from '@/lib/prisma';
import { OrderStatus } from '@prisma/client';

// GET /api/admin/dashboard/stats - Retrieve admin dashboard statistics
export async function GET() {
  try {
    // Check admin authentication
    const authResponse = await validateAdminAccess();
    if (authResponse) return authResponse;
    
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      activeUsers,
      recentRegistrations,
      totalOrders,
      completedOrdersToday,
      pendingOrdersCount,
      pendingKyc,
      volumeLast24h,
      averageOrderSize,
      activeTraders
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { is_active: true } }),
      prisma.user.count({ where: { createdAt: { gte: last24h } } }),
      prisma.order.count(),
      prisma.order.count({
        where: { status: OrderStatus.COMPLETED, createdAt: { gte: startOfDay } }
      }),
      prisma.order.count({ where: { status: OrderStatus.PENDING } }),
      prisma.kYCVerification.count({ where: { status: 'PENDING' } }),
      prisma.order.aggregate({
        _sum: { totalAmount: true },
        where: { status: OrderStatus.COMPLETED, createdAt: { gte: last24h } }
      }).then(r => r._sum.totalAmount || 0),
      prisma.order.aggregate({ _avg: { totalAmount: true } }).then(r => r._avg.totalAmount || 0),
      prisma.order.count({ where: { createdAt: { gte: last24h } }, distinct: ['userId'] })
    ]);

    const dashboardStats = {
      totalUsers,
      activeUsers,
      totalOrders,
      pendingKyc,
      revenueToday: volumeLast24h,
      systemAlerts: 0,
      recentRegistrations,
      completedOrdersToday,
      pendingOrdersCount,
      activeTraders,
      averageOrderSize,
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