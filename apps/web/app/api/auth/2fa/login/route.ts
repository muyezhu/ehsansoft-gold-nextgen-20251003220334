import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/db';
import { verifyTOTP } from '@/lib/mfa';
import { completeTwoFactorAuthentication } from '~/lib/auth';

/**
 * POST /api/auth/2fa/login
 * Verify OTP during login when 2FA is enabled
 */
export async function POST(req: NextRequest) {
  try {
    const { code } = await req.json();
    
    if (!code || typeof code !== 'string' || code.length !== 6) {
      return NextResponse.json(
        { error: 'Invalid verification code' },
        { status: 400 }
      );
    }
    
    // Get the pending user ID from cookie
    const cookieStore = cookies();
    const userIdPending2FA = cookieStore.get('userIdPending2FA')?.value;
    
    if (!userIdPending2FA) {
      return NextResponse.json(
        { error: 'No pending two-factor authentication session' },
        { status: 400 }
      );
    }
    
    // Get the user
    const user = await prisma.user.findUnique({
      where: { id: userIdPending2FA },
      select: {
        id: true,
        twoFactorEnabled: true,
        twoFactorSecret: true,
      },
    });
    
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }
    
    // Check if 2FA is enabled
    if (!user.twoFactorEnabled || !user.twoFactorSecret) {
      return NextResponse.json(
        { error: 'Two-factor authentication is not enabled for this account' },
        { status: 400 }
      );
    }
    
    // Verify the code
    const isValid = verifyTOTP(code, user.twoFactorSecret);
    
    if (!isValid) {
      return NextResponse.json(
        { error: 'Invalid verification code' },
        { status: 401 }
      );
    }
    
    // Mark 2FA as complete
    await completeTwoFactorAuthentication(user.id);
    
    return NextResponse.json({
      success: true,
      message: 'Two-factor authentication successful'
    });
  } catch (error) {
    console.error('Error verifying 2FA during login:', error);
    return NextResponse.json(
      { error: 'Failed to verify two-factor authentication' },
      { status: 500 }
    );
  }
} 