import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';

// GET /api/admin/dashboard/stats - Retrieve admin dashboard statistics
export async function GET() {
  try {
    const session = await getSession();
    
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // Using materialized views for better performance
    
    // 1. Get user statistics
    const userStats = await prisma.$queryRaw`
      SELECT * FROM admin_user_stats
    `;
    
    // 2. Get transaction statistics
    const transactionStats = await prisma.$queryRaw`
      SELECT * FROM admin_transaction_stats
    `;
    
    // 3. Get KYC statistics
    const kycStats = await prisma.$queryRaw`
      SELECT * FROM admin_kyc_stats
    `;
    
    // 4. Get order statistics 
    const orderStats = await prisma.$queryRaw`
      SELECT * FROM admin_order_stats
    `;
    
    // 5. System alerts
    // This is a derived value based on various conditions that might need attention
    let systemAlerts = 0;
    
    // Count stale KYC applications as alerts
    if (kycStats[0]?.stale_kyc_count > 0) {
      systemAlerts += Number(kycStats[0].stale_kyc_count);
    }
    
    // Count large withdrawals as alerts
    if (transactionStats[0]?.large_withdrawals_24h > 0) {
      systemAlerts += Number(transactionStats[0].large_withdrawals_24h);
    }
    
    // Count failed deposits if they exceed a threshold
    if (transactionStats[0]?.failed_deposits_24h > 5) {
      systemAlerts += 1; // Add one alert for this condition
    }
    
    // Refresh the materialized views for the next request
    // We do this asynchronously after sending the response to keep response times low
    setTimeout(async () => {
      try {
        await prisma.$executeRaw`SELECT refresh_admin_materialized_views()`;
      } catch (error) {
        console.error('Error refreshing materialized views:', error);
      }
    }, 0);
    
    return NextResponse.json({
      totalUsers: Number(userStats[0]?.total_users || 0),
      activeUsers: Number(userStats[0]?.active_users_24h || 0),
      totalOrders: Number(orderStats[0]?.total_orders || 0),
      pendingKyc: Number(kycStats[0]?.pending_kyc_count || 0),
      revenueToday: Number(transactionStats[0]?.revenue_today || 0),
      volumeLast24h: Number(transactionStats[0]?.trading_volume_24h || 0),
      failedDeposits: Number(transactionStats[0]?.failed_deposits_24h || 0),
      systemAlerts
    }, { status: 200 });
  } catch (error) {
    console.error('Error fetching admin dashboard stats:', error);
    
    // Fallback to direct DB queries if materialized views fail
    try {
      // Get current date and 24 hours ago
      const now = new Date();
      const oneDayAgo = new Date(now);
      oneDayAgo.setHours(now.getHours() - 24);
      
      // 1. Total users count
      const totalUsers = await prisma.user.count();
      
      // 2. 24h trading volume
      const volumeLast24h = await prisma.transaction.aggregate({
        where: {
          transactionType: 'ORDER_SETTLEMENT',
          status: 'COMPLETED',
          createdAt: {
            gte: oneDayAgo
          }
        },
        _sum: {
          amount: true
        }
      });
      
      // 3. Pending KYC verifications
      const pendingKycCount = await prisma.kycVerification.count({
        where: {
          status: 'PENDING'
        }
      });
      
      // 4. Failed deposits in last 24h
      const failedDeposits = await prisma.transaction.count({
        where: {
          transactionType: 'DEPOSIT',
          status: 'FAILED',
          createdAt: {
            gte: oneDayAgo
          }
        }
      });
      
      // 5. Active users in last 24h
      const activeUsers = await prisma.user.count({
        where: {
          lastLoginAt: {
            gte: oneDayAgo
          }
        }
      });
      
      // 6. Total orders count
      const totalOrders = await prisma.order.count();
      
      // 7. Revenue today (from fees)
      const todayStart = new Date(now);
      todayStart.setHours(0, 0, 0, 0);
      
      const revenueToday = await prisma.transaction.aggregate({
        where: {
          transactionType: 'FEE',
          status: 'COMPLETED',
          createdAt: {
            gte: todayStart
          }
        },
        _sum: {
          amount: true
        }
      });
      
      return NextResponse.json({
        totalUsers,
        activeUsers,
        totalOrders,
        pendingKyc: pendingKycCount,
        revenueToday: revenueToday._sum.amount || 0,
        volumeLast24h: volumeLast24h._sum.amount || 0,
        failedDeposits,
        systemAlerts: failedDeposits > 5 ? 1 : 0 // Simple alert logic for fallback
      }, { status: 200 });
    } catch (fallbackError) {
      console.error('Fallback queries also failed:', fallbackError);
      return NextResponse.json({ error: 'Failed to fetch dashboard statistics' }, { status: 500 });
    }
  }
} 