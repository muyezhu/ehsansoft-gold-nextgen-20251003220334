import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';

// Define types for our database entities
interface User {
  id: string;
  name: string | null;
  email: string | null;
}

interface Transaction {
  id: string;
  userId: string;
  transactionType: string;
  amount: number | bigint;
  currency: string;
  status: string;
  createdAt: Date;
  user?: User;
}

export async function GET() {
  try {
    const session = await getSession();
    
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // In a real implementation, this would fetch from the database
    // This is a mock implementation
    
    // Fetch most recent alerts from the database
    const now = new Date();
    const oneDayAgo = new Date(now);
    oneDayAgo.setHours(now.getHours() - 24);
    
    // 1. Get large withdrawals
    const largeWithdrawals = await prisma.transaction.findMany({
      where: {
        transactionType: 'WITHDRAWAL',
        amount: {
          gt: 1000000000 // 1 billion (in smallest currency unit)
        },
        createdAt: {
          gte: oneDayAgo
        }
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: 10
    });
    
    // 2. Get price feed gaps (would come from a dedicated price_feed_errors table in production)
    // This is mocked for now
    const priceFeedErrors: any[] = [];
    
    // 3. Get failed transactions
    const failedTransactions = await prisma.transaction.findMany({
      where: {
        status: 'FAILED',
        createdAt: {
          gte: oneDayAgo
        }
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: 10
    });
    
    // 4. Get suspicious activity logs
    // Would come from a security_logs table in production
    // Mocked for now
    const suspiciousActivities: any[] = [];
    
    // Transform database records into alert format
    const alerts = [
      // Map large withdrawals to alerts
      ...largeWithdrawals.map((tx: Transaction, index: number) => ({
        id: `withdrawal-${tx.id}`,
        type: 'large_withdrawal',
        severity: Number(tx.amount) > 5000000000 ? 'critical' : 'high',
        timestamp: tx.createdAt.toISOString(),
        message: `Large withdrawal of ${(Number(tx.amount) / 10000).toLocaleString()} تومان detected`,
        details: {
          userId: tx.userId,
          userName: tx.user?.name,
          amount: Number(tx.amount),
          currency: tx.currency,
          transactionId: tx.id
        },
        status: index === 0 ? 'new' : index % 3 === 0 ? 'acknowledged' : 'resolved'
      })),
      
      // Add a mock price feed gap if we don't have real ones yet
      {
        id: 'price-feed-1',
        type: 'price_feed_gap',
        severity: 'high',
        timestamp: new Date(Date.now() - 15 * 60000).toISOString(),
        message: 'Price feed gap detected for 4 minutes',
        details: {
          duration: 240
        },
        status: 'new'
      },
      
      // Map failed transactions to alerts
      ...failedTransactions.map((tx: Transaction, index: number) => ({
        id: `failed-tx-${tx.id}`,
        type: 'failed_transaction',
        severity: 'medium',
        timestamp: tx.createdAt.toISOString(),
        message: `Failed ${tx.transactionType.toLowerCase()} transaction`,
        details: {
          userId: tx.userId,
          userName: tx.user?.name,
          amount: Number(tx.amount),
          currency: tx.currency,
          transactionId: tx.id
        },
        status: index % 2 === 0 ? 'new' : 'acknowledged'
      })),
      
      // Add some suspicious activity mock data
      {
        id: 'suspicious-1',
        type: 'suspicious_activity',
        severity: 'medium',
        timestamp: new Date(Date.now() - 45 * 60000).toISOString(),
        message: 'Multiple failed login attempts',
        details: {
          userId: '12345',
          userName: 'Reza Karimi'
        },
        status: 'acknowledged'
      }
    ];
    
    return NextResponse.json({ alerts }, { status: 200 });
  } catch (error) {
    console.error('Error fetching risk alerts:', error);
    return NextResponse.json({ error: 'Failed to fetch risk alerts' }, { status: 500 });
  }
} 