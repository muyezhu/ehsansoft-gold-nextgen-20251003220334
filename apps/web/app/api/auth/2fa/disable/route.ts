import { NextRequest, NextResponse } from 'next/server';
import { twoFactorService } from '../../../../../lib/services/twoFactorService';
import { getSession } from '../../../../../lib/auth';
import { prisma } from '../../../../../lib/db';

export async function POST(req: NextRequest) {
  try {
    // Get the authenticated user
    const session = await getSession();
    const user = session?.user;
    
    if (!user || !user.sub) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }
    
    // Parse the request body
    const body = await req.json();
    const { token, recoveryCode } = body;
    
    if (!token && !recoveryCode) {
      return NextResponse.json(
        { error: 'Verification token or recovery code is required' },
        { status: 400 }
      );
    }
    
    // Get user from database
    const dbUser = await prisma.user.findUnique({
      where: { auth0Id: user.sub },
      select: { 
        id: true, 
        twoFactorEnabled: true, 
        twoFactorSecret: true,
        twoFactorRecoveryCodes: true
      }
    });
    
    if (!dbUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }
    
    // Check if 2FA is enabled
    if (!dbUser.twoFactorEnabled) {
      return NextResponse.json(
        { error: 'Two-factor authentication is not enabled' },
        { status: 400 }
      );
    }
    
    let isAuthenticated = false;
    
    // Verify using token or recovery code
    if (token && dbUser.twoFactorSecret) {
      isAuthenticated = twoFactorService.verifyToken(dbUser.twoFactorSecret, token);
    } else if (recoveryCode) {
      isAuthenticated = await twoFactorService.verifyRecoveryCode(dbUser.id, recoveryCode);
    }
    
    if (!isAuthenticated) {
      return NextResponse.json(
        { error: 'Invalid verification token or recovery code' },
        { status: 400 }
      );
    }
    
    // Disable 2FA
    await twoFactorService.disableTwoFactor(dbUser.id);
    
    return NextResponse.json({
      success: true,
      message: 'Two-factor authentication disabled successfully'
    });
    
  } catch (error) {
    console.error('Error disabling 2FA:', error);
    return NextResponse.json(
      { error: 'Failed to disable two-factor authentication' },
      { status: 500 }
    );
  }
} 