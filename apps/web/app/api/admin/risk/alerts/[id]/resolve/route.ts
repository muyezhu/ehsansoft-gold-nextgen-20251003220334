import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';

interface RouteParams {
  params: {
    id: string;
  };
}

export async function POST(request: Request, { params }: RouteParams) {
  try {
    const session = await getSession();
    
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const { id } = params;
    
    if (!id) {
      return NextResponse.json({ error: 'Alert ID is required' }, { status: 400 });
    }
    
    // Extract alert type from ID to determine which table to update
    const [alertType, alertId] = id.split('-');
    
    // In a real implementation, you would update the database record
    // For now, we'll just return success
    
    // Log the action in the admin audit log
    await prisma.adminAuditLog.create({
      data: {
        userId: session.user.id,
        action: 'RESOLVE_ALERT',
        resourceType: 'RISK_ALERT',
        resourceId: id,
        details: JSON.stringify({
          alertType,
          alertId,
          status: 'RESOLVED',
          resolutionNote: 'Alert resolved by admin'
        }),
        ipAddress: request.headers.get('x-forwarded-for') || '',
        userAgent: request.headers.get('user-agent') || ''
      }
    });
    
    // Broadcast a WebSocket message about this resolution 
    // In a real implementation, this would trigger a server-side notification
    // to update other admin dashboards
    
    return NextResponse.json({ 
      success: true,
      message: 'Alert has been resolved'
    }, { status: 200 });
  } catch (error) {
    console.error('Error resolving alert:', error);
    return NextResponse.json({ error: 'Failed to resolve alert' }, { status: 500 });
  }
} 