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
    const { phoneNumber, token } = body;
    
    if (!phoneNumber) {
      return NextResponse.json(
        { error: 'Phone number is required' },
        { status: 400 }
      );
    }
    
    // Get user from database
    const dbUser = await prisma.user.findUnique({
      where: { auth0Id: user.sub },
      select: { 
        id: true, 
        twoFactorEnabled: true, 
        twoFactorSecret: true 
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
        { error: 'Two-factor authentication must be enabled first' },
        { status: 400 }
      );
    }
    
    // If token is provided, verify it
    if (token && dbUser.twoFactorSecret) {
      const isValid = twoFactorService.verifyToken(dbUser.twoFactorSecret, token);
      
      if (!isValid) {
        return NextResponse.json(
          { error: 'Invalid verification token' },
          { status: 400 }
        );
      }
    }
    
    // Add backup phone number
    const backupId = await twoFactorService.addBackupPhone(dbUser.id, phoneNumber);
    
    // Send verification code to the phone number
    const sent = await twoFactorService.sendSMSCode(dbUser.id, phoneNumber);
    
    if (!sent) {
      return NextResponse.json(
        { error: 'Failed to send verification code' },
        { status: 500 }
      );
    }
    
    return NextResponse.json({
      success: true,
      message: 'Verification code sent to phone number',
      backupId
    });
    
  } catch (error) {
    console.error('Error adding SMS backup:', error);
    return NextResponse.json(
      { error: 'Failed to add SMS backup' },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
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
    const { backupId, code } = body;
    
    if (!backupId || !code) {
      return NextResponse.json(
        { error: 'Backup ID and verification code are required' },
        { status: 400 }
      );
    }
    
    // Get user from database
    const dbUser = await prisma.user.findUnique({
      where: { auth0Id: user.sub },
      select: { id: true }
    });
    
    if (!dbUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }
    
    // Verify the SMS code
    const isValid = await twoFactorService.verifySMSCode(dbUser.id, code);
    
    if (!isValid) {
      return NextResponse.json(
        { error: 'Invalid verification code' },
        { status: 400 }
      );
    }
    
    // Mark backup phone as verified
    await twoFactorService.verifyBackupPhone(backupId);
    
    return NextResponse.json({
      success: true,
      message: 'Phone number verified successfully'
    });
    
  } catch (error) {
    console.error('Error verifying SMS backup:', error);
    return NextResponse.json(
      { error: 'Failed to verify SMS backup' },
      { status: 500 }
    );
  }
} 