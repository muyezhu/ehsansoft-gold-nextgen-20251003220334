import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { 
  setupTwoFactor, 
  verifyTwoFactorSetup, 
  generateAndSendSMSCode, 
  disableTwoFactor,
  validateTwoFactorLogin,
  generateTOTPUri
} from '@/lib/auth/two-factor';
import { prisma } from '@/lib/prisma';

// Setup 2FA for a user
export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' }, 
        { status: 401 }
      );
    }
    
    const { method, phoneNumber } = await request.json();
    
    if (!method || (method !== 'APP' && method !== 'SMS')) {
      return NextResponse.json(
        { error: 'Invalid 2FA method' }, 
        { status: 400 }
      );
    }
    
    if (method === 'SMS' && !phoneNumber) {
      return NextResponse.json(
        { error: 'Phone number is required for SMS method' }, 
        { status: 400 }
      );
    }
    
    const twoFactorAuth = await setupTwoFactor(
      session.user.id, 
      method, 
      phoneNumber
    );
    
    // For SMS method, generate and send a code
    if (method === 'SMS') {
      await generateAndSendSMSCode(session.user.id);
      
      return NextResponse.json({
        success: true,
        message: 'SMS code sent for verification'
      });
    }
    
    // For app method, return the URI for QR code
    if (method === 'APP') {
      const user = await prisma.user.findUnique({
        where: { id: session.user.id }
      });
      
      if (!user) {
        return NextResponse.json(
          { error: 'User not found' }, 
          { status: 404 }
        );
      }
      
      const uri = generateTOTPUri(user, twoFactorAuth.secret);
      
      return NextResponse.json({
        success: true,
        uri,
        secret: twoFactorAuth.secret
      });
    }
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error setting up 2FA:', error);
    return NextResponse.json(
      { error: 'Failed to setup two-factor authentication' }, 
      { status: 500 }
    );
  }
}

// Get current 2FA status
export async function GET() {
  try {
    const session = await getSession();
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' }, 
        { status: 401 }
      );
    }
    
    const twoFactorAuth = await prisma.twoFactorAuth.findUnique({
      where: { userId: session.user.id },
      select: {
        method: true,
        verified: true,
        phoneNumber: true,
        createdAt: true
      }
    });
    
    if (!twoFactorAuth) {
      return NextResponse.json({ enabled: false });
    }
    
    return NextResponse.json({
      enabled: true,
      ...twoFactorAuth
    });
  } catch (error) {
    console.error('Error fetching 2FA status:', error);
    return NextResponse.json(
      { error: 'Failed to get two-factor authentication status' }, 
      { status: 500 }
    );
  }
}

// Delete/disable 2FA
export async function DELETE() {
  try {
    const session = await getSession();
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' }, 
        { status: 401 }
      );
    }
    
    await disableTwoFactor(session.user.id);
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error disabling 2FA:', error);
    return NextResponse.json(
      { error: 'Failed to disable two-factor authentication' }, 
      { status: 500 }
    );
  }
} 