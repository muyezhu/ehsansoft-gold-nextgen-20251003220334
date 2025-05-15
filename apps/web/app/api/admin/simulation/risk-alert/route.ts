import { NextRequest, NextResponse } from 'next/server';
import { redis } from '@/lib/redis';
import { getSession } from '@/lib/auth';

// Risk alert types and severities
type RiskAlertType = 'large_withdrawal' | 'price_feed_gap' | 'failed_transaction' | 'suspicious_activity';
type RiskSeverity = 'low' | 'medium' | 'high' | 'critical';

/**
 * This endpoint allows manual simulation of risk alerts for testing purposes
 * POST /api/admin/simulation/risk-alert
 */
export async function POST(request: NextRequest) {
  try {
    // Verify admin session
    const session = await getSession();
    
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // Parse request body
    const body = await request.json();
    
    // Get alert type or use random
    const type = body.type as RiskAlertType || 
      ['large_withdrawal', 'price_feed_gap', 'failed_transaction', 'suspicious_activity'][
        Math.floor(Math.random() * 4)
      ];
      
    // Get severity or use random  
    const severity = body.severity as RiskSeverity || 
      ['low', 'medium', 'high', 'critical'][
        Math.floor(Math.random() * 4)
      ];
    
    // Generate alert based on type
    let message = '';
    let details: any = {};
    
    switch (type) {
      case 'large_withdrawal':
        const amount = body.amount || Math.floor((Math.random() * 10 + 1) * 1_000_000_000); // 1-10 billion IRT
        message = body.message || `Large withdrawal of ${(amount / 10000).toLocaleString()} تومان detected`;
        details = {
          userId: body.userId || `user-${Math.floor(Math.random() * 1000)}`,
          userName: body.userName || `User ${Math.floor(Math.random() * 100)}`,
          amount,
          currency: 'IRT',
          transactionId: body.transactionId || `tx-${Date.now()}`
        };
        break;
      case 'price_feed_gap':
        const duration = body.duration || Math.floor(Math.random() * 300 + 60); // 1-5 minute gap
        message = body.message || `Price feed gap detected for ${Math.floor(duration / 60)} minutes`;
        details = { duration };
        break;
      case 'failed_transaction':
        message = body.message || 'Transaction failed multiple times';
        details = {
          userId: body.userId || `user-${Math.floor(Math.random() * 1000)}`,
          transactionId: body.transactionId || `tx-${Date.now()}`
        };
        break;
      case 'suspicious_activity':
        message = body.message || 'Suspicious login attempts detected';
        details = {
          userId: body.userId || `user-${Math.floor(Math.random() * 1000)}`,
          userName: body.userName || `User ${Math.floor(Math.random() * 100)}`
        };
        break;
    }
    
    // Create alert object
    const alert = {
      id: body.id || `alert-${Date.now()}`,
      type,
      severity,
      timestamp: new Date().toISOString(),
      message,
      details,
      status: 'new'
    };
    
    // Create event data
    const eventData = {
      event: 'risk_alert',
      data: {
        type: 'risk_alert',
        alert
      }
    };
    
    // Publish to Redis for WebSocket distribution
    await redis.publish('risk_alerts', JSON.stringify(eventData));
    
    // Return success
    return NextResponse.json({ 
      success: true,
      message: 'Risk alert simulated successfully',
      alert 
    });
  } catch (error) {
    console.error('Error simulating risk alert:', error);
    return NextResponse.json({ error: 'Failed to simulate risk alert' }, { status: 500 });
  }
} 