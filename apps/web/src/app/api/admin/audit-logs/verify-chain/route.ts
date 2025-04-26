import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@auth0/nextjs-auth0';
import { hasPermission } from '@/lib/auth0';
import { AuditLogService } from '@/lib/services/auditLog';

export async function GET(req: NextRequest) {
  try {
    // Check authentication and authorization
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check admin permission
    if (!hasPermission(session.user, 'admin:audit')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Verify the audit log chain
    const isValid = await AuditLogService.verifyChain();

    // Add log entry for the verification itself
    await AuditLogService.logEvent({
      userId: session.user.sub,
      action: 'verify_chain',
      resourceType: 'audit_log',
      details: {
        result: isValid ? 'valid' : 'invalid',
        verifiedAt: new Date().toISOString(),
      },
      metadata: {
        userAgent: req.headers.get('user-agent') || 'unknown',
      },
      ipAddress: req.headers.get('x-forwarded-for') || 
                 req.headers.get('x-real-ip') || 
                 'unknown',
    });

    return NextResponse.json({ valid: isValid });
  } catch (error) {
    console.error('Error verifying audit log chain:', error);
    return NextResponse.json(
      { error: 'Failed to verify audit log chain', valid: false },
      { status: 500 }
    );
  }
} 