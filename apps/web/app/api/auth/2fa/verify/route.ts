import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { prisma } from '@/lib/db';
import { authOptions } from '@/lib/auth';
import { verifyTOTP, generateRecoveryCodes } from '@/lib/mfa';
import { cookies } from 'next/headers';
import { completeTwoFactorAuthentication } from '~/lib/auth';
import * as otplib from 'otplib';

/**
 * POST /api/auth/2fa/verify
 * Verify the 2FA code and enable 2FA if valid
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }
    
    const { code } = await req.json();
    
    if (!code || typeof code !== 'string' || code.length !== 6) {
      return NextResponse.json(
        { error: 'Invalid verification code' },
        { status: 400 }
      );
    }
    
    const userId = session.user.id;
    const user = await prisma.user.findUnique({
      where: { id: userId },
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
    
    // Check if 2FA is already enabled
    if (user.twoFactorEnabled) {
      return NextResponse.json(
        { error: 'Two-factor authentication is already enabled' },
        { status: 400 }
      );
    }
    
    // Check if we have a secret
    if (!user.twoFactorSecret) {
      return NextResponse.json(
        { error: 'Two-factor authentication setup not initialized' },
        { status: 400 }
      );
    }
    
    // Verify the code
    const isValid = verifyTOTP(code, user.twoFactorSecret);
    
    if (!isValid) {
      return NextResponse.json(
        { error: 'Invalid verification code' },
        { status: 400 }
      );
    }
    
    // Generate recovery codes
    const recoveryCodes = generateRecoveryCodes();
    
    // Enable 2FA and store recovery codes
    await prisma.user.update({
      where: { id: userId },
      data: {
        twoFactorEnabled: true,
        twoFactorRecoveryCodes: recoveryCodes,
      },
    });
    
    // Update the session to complete 2FA
    await completeTwoFactorAuthentication(user.id);
    
    return NextResponse.json({
      success: true,
      recoveryCodes,
    });
  } catch (error) {
    console.error('Error verifying 2FA:', error);
    return NextResponse.json(
      { error: 'Failed to verify two-factor authentication' },
      { status: 500 }
    );
  }
} 