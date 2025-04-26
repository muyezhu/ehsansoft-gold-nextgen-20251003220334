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
    
    // Check if user exists in our database
    const dbUser = await prisma.user.findUnique({
      where: { auth0Id: user.sub },
      select: { id: true, email: true, twoFactorEnabled: true }
    });
    
    if (!dbUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }
    
    // Check if 2FA is already enabled
    if (dbUser.twoFactorEnabled) {
      return NextResponse.json(
        { error: 'Two-factor authentication is already enabled' },
        { status: 400 }
      );
    }
    
    // Generate a new secret
    const secret = twoFactorService.generateSecret(dbUser.id, dbUser.email);
    
    // Generate QR code
    const qrCode = await twoFactorService.generateQRCode(secret, dbUser.email);
    
    // Store the secret temporarily for verification
    // In a real app, you might want to store this in Redis with an expiry
    await prisma.user.update({
      where: { id: dbUser.id },
      data: { 
        tempTwoFactorSecret: secret,
        updatedAt: new Date() 
      }
    });
    
    return NextResponse.json({
      secret,
      qrCode
    });
    
  } catch (error) {
    console.error('Error setting up 2FA:', error);
    return NextResponse.json(
      { error: 'Failed to set up two-factor authentication' },
      { status: 500 }
    );
  }
} 