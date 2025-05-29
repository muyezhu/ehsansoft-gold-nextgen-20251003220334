import { NextRequest, NextResponse } from 'next/server';
import { auth0 } from '@/lib/auth0-client';
import { prisma } from '@/lib/db';

/**
 * GET /api/auth/2fa/status
 * Get the two-factor authentication status for the current user
 */
export async function GET(req: NextRequest) {
  try {
    const session = await auth0.getSession(req);
    
    if (!session?.user?.sub) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }
    
    const userId = session.user.sub;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        twoFactorEnabled: true,
        twoFactorMethod: true,
        twoFactorLastVerified: true,
      },
    });
    
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({
      success: true,
      enabled: user.twoFactorEnabled,
      method: user.twoFactorMethod,
      lastVerified: user.twoFactorLastVerified,
    });
  } catch (error) {
    console.error('Error getting 2FA status:', error);
    return NextResponse.json(
      { error: 'Failed to get two-factor authentication status' },
      { status: 500 }
    );
  }
}