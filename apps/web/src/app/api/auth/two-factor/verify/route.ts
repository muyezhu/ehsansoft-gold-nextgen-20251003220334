import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { verifyTwoFactorSetup, generateAndSendSMSCode } from '@/lib/auth/two-factor';
import { prisma } from '@/lib/prisma';

// Verify 2FA setup
export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' }, 
        { status: 401 }
      );
    }
    
    const { code } = await request.json();
    
    if (!code) {
      return NextResponse.json(
        { error: 'Verification code is required' }, 
        { status: 400 }
      );
    }
    
    const isVerified = await verifyTwoFactorSetup(session.user.id, code);
    
    if (!isVerified) {
      return NextResponse.json(
        { error: 'Invalid verification code' }, 
        { status: 400 }
      );
    }
    
    return NextResponse.json({
      success: true,
      message: 'Two-factor authentication has been successfully set up'
    });
  } catch (error: any) {
    console.error('Error verifying 2FA setup:', error);
    
    return NextResponse.json(
      { error: error.message || 'Failed to verify two-factor authentication' }, 
      { status: 500 }
    );
  }
}

// Request a new SMS code
export async function PUT(request: NextRequest) {
  try {
    const session = await getSession();
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' }, 
        { status: 401 }
      );
    }
    
    // Check if the user has SMS-based 2FA
    const twoFactorAuth = await prisma.twoFactorAuth.findUnique({
      where: { userId: session.user.id }
    });
    
    if (!twoFactorAuth) {
      return NextResponse.json(
        { error: 'Two-factor authentication not set up' }, 
        { status: 400 }
      );
    }
    
    if (twoFactorAuth.method !== 'SMS') {
      return NextResponse.json(
        { error: 'SMS method is not enabled for this user' }, 
        { status: 400 }
      );
    }
    
    // Generate and send a new SMS code
    await generateAndSendSMSCode(session.user.id);
    
    return NextResponse.json({
      success: true,
      message: 'Verification code sent successfully'
    });
  } catch (error: any) {
    console.error('Error sending SMS code:', error);
    
    return NextResponse.json(
      { error: error.message || 'Failed to send verification code' }, 
      { status: 500 }
    );
  }
} 