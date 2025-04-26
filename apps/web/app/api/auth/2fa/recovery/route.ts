import { NextRequest, NextResponse } from 'next/server';
import { twoFactorService } from '../../../../../lib/services/twoFactorService';
import { getSession } from '../../../../../lib/auth';
import { prisma } from '../../../../../lib/db';

// Get recovery codes
export async function GET(req: NextRequest) {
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
    
    // Get user from database
    const dbUser = await prisma.user.findUnique({
      where: { auth0Id: user.sub },
      select: { 
        id: true, 
        twoFactorEnabled: true, 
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
    
    // Return recovery codes
    return NextResponse.json({
      recoveryCodes: dbUser.twoFactorRecoveryCodes,
      remainingCodes: dbUser.twoFactorRecoveryCodes.length
    });
    
  } catch (error) {
    console.error('Error retrieving recovery codes:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve recovery codes' },
      { status: 500 }
    );
  }
}

// Generate new recovery codes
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
    const { token } = body;
    
    if (!token) {
      return NextResponse.json(
        { error: 'Verification token is required' },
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
    if (!dbUser.twoFactorEnabled || !dbUser.twoFactorSecret) {
      return NextResponse.json(
        { error: 'Two-factor authentication is not enabled' },
        { status: 400 }
      );
    }
    
    // Verify token
    const isValid = twoFactorService.verifyToken(dbUser.twoFactorSecret, token);
    
    if (!isValid) {
      return NextResponse.json(
        { error: 'Invalid verification token' },
        { status: 400 }
      );
    }
    
    // Generate new recovery codes
    const recoveryCodes = await twoFactorService.generateRecoveryCodes();
    
    // Save new recovery codes
    await prisma.user.update({
      where: { id: dbUser.id },
      data: { twoFactorRecoveryCodes: recoveryCodes }
    });
    
    return NextResponse.json({
      success: true,
      message: 'New recovery codes generated successfully',
      recoveryCodes
    });
    
  } catch (error) {
    console.error('Error generating recovery codes:', error);
    return NextResponse.json(
      { error: 'Failed to generate recovery codes' },
      { status: 500 }
    );
  }
} 