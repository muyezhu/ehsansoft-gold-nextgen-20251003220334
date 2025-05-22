import { NextResponse } from 'next/server';
import { validateAdminAccess } from '@/lib/api/admin-auth';

// Define the type for audit log entries
interface AuditLogEntry {
  id: string;
  action: 'paused' | 'resumed';
  timestamp: string;
  admin_id: string;
  admin_email: string;
  // Fields that are only present for 'paused' action
  reason?: string;
  restriction_level?: string;
  auto_resume_at?: string | null;
}

// In a real application, this would be stored in a database
// For this demo, we'll use an in-memory array
const auditLogs: AuditLogEntry[] = [
  {
    id: 'log-001',
    action: 'paused',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(), // 3 hours ago
    admin_id: 'admin-001',
    admin_email: 'admin@melligold.com',
    reason: 'Suspicious trading activity detected by automated system',
    restriction_level: 'full',
    auto_resume_at: null
  },
  {
    id: 'log-002',
    action: 'resumed',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2.5).toISOString(), // 2.5 hours ago
    admin_id: 'admin-001',
    admin_email: 'admin@melligold.com'
  },
  {
    id: 'log-003',
    action: 'paused',
    timestamp: new Date(Date.now() - 1000 * 60 * 60).toISOString(), // 1 hour ago
    admin_id: 'admin-002',
    admin_email: 'security@melligold.com',
    reason: 'Maintenance - Updating price feeds',
    restriction_level: 'read_only',
    auto_resume_at: new Date(Date.now() + 1000 * 60 * 30).toISOString() // 30 min from now
  },
  {
    id: 'log-004',
    action: 'paused',
    timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(), // 30 min ago
    admin_id: 'admin-003',
    admin_email: 'risk@melligold.com',
    reason: 'High volatility protection - limiting transaction amounts',
    restriction_level: 'amount_limited',
    auto_resume_at: null
  },
  {
    id: 'log-005',
    action: 'resumed',
    timestamp: new Date(Date.now() - 1000 * 60 * 25).toISOString(), // 25 min ago
    admin_id: 'admin-003',
    admin_email: 'risk@melligold.com'
  }
];

// Create some additional mock data
for (let i = 6; i <= 20; i++) {
  const daysAgo = Math.floor(Math.random() * 10) + 1;
  const isEven = i % 2 === 0;
  const action = isEven ? 'paused' : 'resumed';
  
  const baseEntry = {
    id: `log-${i.toString().padStart(3, '0')}`,
    action: action as 'paused' | 'resumed',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24 * daysAgo).toISOString(),
    admin_id: `admin-00${1 + Math.floor(Math.random() * 3)}`,
    admin_email: ['admin@melligold.com', 'security@melligold.com', 'risk@melligold.com'][Math.floor(Math.random() * 3)],
  };
  
  if (action === 'paused') {
    // Add pause-specific fields
    auditLogs.push({
      ...baseEntry,
      reason: ['Scheduled maintenance', 'Risk management', 'Market volatility', 'Technical issues'][Math.floor(Math.random() * 4)],
      restriction_level: ['full', 'read_only', 'amount_limited'][Math.floor(Math.random() * 3)],
      auto_resume_at: Math.random() > 0.5 ? new Date(Date.now() - 1000 * 60 * 60 * 24 * (daysAgo - 0.5)).toISOString() : null
    });
  } else {
    // For 'resumed' action, just use the base entry
    auditLogs.push(baseEntry);
  }
}

// Sort logs by timestamp (most recent first)
auditLogs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

export async function GET(request: Request) {
  try {
    // Check admin authentication
    const authResponse = await validateAdminAccess();
    if (authResponse) return authResponse;
    
    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '10', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);
    const action = searchParams.get('action');
    
    // Filter logs by action if provided
    let filteredLogs = auditLogs;
    if (action && action !== 'all') {
      filteredLogs = auditLogs.filter(log => log.action === action);
    }
    
    // Apply pagination
    const paginatedLogs = filteredLogs.slice(offset, offset + limit);
    
    return NextResponse.json({
      logs: paginatedLogs,
      total: filteredLogs.length
    });
  } catch (error) {
    console.error('Error fetching audit logs:', error);
    return NextResponse.json(
      { error: 'Failed to fetch audit logs' },
      { status: 500 }
    );
  }
} 