import { NextRequest } from 'next/server';
import { createSubscriber } from '@/lib/redis';
import { getSession } from '@/lib/auth';

// Store active connections
const activeConnections = new Set<string>();

// Mock risk alert types
type RiskAlertType = 'large_withdrawal' | 'price_feed_gap' | 'failed_transaction' | 'suspicious_activity';
type RiskSeverity = 'low' | 'medium' | 'high' | 'critical';

// Mock function to simulate random risk alerts for demonstration
function simulateRiskAlert(adminId: string) {
  const types: RiskAlertType[] = ['large_withdrawal', 'price_feed_gap', 'failed_transaction', 'suspicious_activity'];
  const severities: RiskSeverity[] = ['low', 'medium', 'high', 'critical'];
  
  const type = types[Math.floor(Math.random() * types.length)];
  const severity = severities[Math.floor(Math.random() * severities.length)];
  
  let message = '';
  let details: any = {};
  
  switch (type) {
    case 'large_withdrawal':
      const amount = Math.floor((Math.random() * 10 + 1) * 1000000000); // 1-10 billion IRT
      message = `Large withdrawal of ${(amount / 10000).toLocaleString()} تومان detected`;
      details = {
        userId: `user-${Math.floor(Math.random() * 1000)}`,
        userName: `User ${Math.floor(Math.random() * 100)}`,
        amount,
        currency: 'IRT',
        transactionId: `tx-${Date.now()}`
      };
      break;
    case 'price_feed_gap':
      const duration = Math.floor(Math.random() * 300 + 60); // 1-5 minute gap
      message = `Price feed gap detected for ${Math.floor(duration / 60)} minutes`;
      details = { duration };
      break;
    case 'failed_transaction':
      message = 'Transaction failed multiple times';
      details = {
        userId: `user-${Math.floor(Math.random() * 1000)}`,
        transactionId: `tx-${Date.now()}`
      };
      break;
    case 'suspicious_activity':
      message = 'Suspicious login attempts detected';
      details = {
        userId: `user-${Math.floor(Math.random() * 1000)}`,
        userName: `User ${Math.floor(Math.random() * 100)}`
      };
      break;
  }
  
  return {
    id: `alert-${Date.now()}`,
    type,
    severity,
    timestamp: new Date().toISOString(),
    message,
    details,
    status: 'new'
  };
}

export async function GET(req: NextRequest) {
  const session = await getSession();
  
  // Only allow admin users to connect
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return new Response('Unauthorized', { status: 401 });
  }
  
  const adminId = session.user.id.toString();
  
  // Add active connection
  activeConnections.add(adminId);
  
  // Create stream
  const stream = new ReadableStream({
    start(controller) {
      // Helper function to send SSE messages
      const sendMessage = (data: any) => {
        controller.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(data)}\n\n`));
      };
      
      // Send initial connection message
      sendMessage({
        event: 'connected',
        data: { adminId, timestamp: new Date().toISOString() }
      });
      
      // Send a simulated risk alert within 3 seconds of connection
      const initialAlertTimeout = setTimeout(() => {
        const alert = simulateRiskAlert(adminId);
        sendMessage({
          event: 'risk_alert',
          data: { type: 'risk_alert', alert }
        });
      }, Math.random() * 2000 + 1000); // 1-3 seconds
      
      // Setup periodic alerts for demonstration
      const intervalId = setInterval(() => {
        if (Math.random() > 0.7) { // 30% chance of a new alert
          const alert = simulateRiskAlert(adminId);
          sendMessage({
            event: 'risk_alert',
            data: { type: 'risk_alert', alert }
          });
        }
      }, 20000); // every 20 seconds
      
      // Setup cleanup on client disconnect
      req.signal.addEventListener('abort', () => {
        clearTimeout(initialAlertTimeout);
        clearInterval(intervalId);
        activeConnections.delete(adminId);
        controller.close();
      });
    }
  });
  
  // Return SSE response
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive'
    }
  });
} 