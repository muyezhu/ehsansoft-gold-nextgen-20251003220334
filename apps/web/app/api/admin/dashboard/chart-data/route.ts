import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { validateAdminAccess } from '@/lib/api/admin-auth';

export async function GET() {
  try {
    const authResponse = await validateAdminAccess();
    if (authResponse) return authResponse;

    const now = new Date();
    const startMonth = new Date(now.getFullYear(), now.getMonth() - 6, 1);

    // Monthly trading volume for last 6 months
    const tradingVolume = await prisma.$queryRawUnsafe<any[]>(
      `SELECT to_char(date_trunc('month', "createdAt"), 'YYYY-MM') AS month, SUM("amount")::float AS volume
       FROM "transactions"
       WHERE "createdAt" >= $1
       GROUP BY 1
       ORDER BY 1`,
      startMonth
    );

    // Monthly user registrations for last 6 months
    const userGrowth = await prisma.$queryRawUnsafe<any[]>(
      `SELECT to_char(date_trunc('month', "createdAt"), 'YYYY-MM') AS month, COUNT(*) AS users
       FROM "users"
       WHERE "createdAt" >= $1
       GROUP BY 1
       ORDER BY 1`,
      startMonth
    );

    // Distribution of order assets
    const productDistribution = await prisma.$queryRawUnsafe<any[]>(
      `SELECT "asset" AS name, COUNT(*)::int AS value
       FROM "orders"
       GROUP BY 1
       ORDER BY 2 DESC`
    );

    return NextResponse.json({ tradingVolume, userGrowth, productDistribution });
  } catch (error) {
    console.error('Error fetching chart data:', error);
    return NextResponse.json({ error: 'Failed to fetch chart data' }, { status: 500 });
  }
}
