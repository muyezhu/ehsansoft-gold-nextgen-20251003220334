import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { prisma } from '@/lib/db';
import { authOptions } from '@/lib/auth';
import { generateSecret, generateOTPAuthURL, generateQRCode } from '@/lib/mfa';

/**
 * POST /api/auth/2fa/setup
 * Start 2FA setup by generating a secret and QR code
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
    
    const userId = session.user.id;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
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
    
    // Generate new secret
    const secret = generateSecret();
    
    // Generate OTP Auth URL (for QR code)
    const otpauthUrl = generateOTPAuthURL(user.email, secret, 'MelliGold');
    
    // Generate QR code as data URL
    const qrCodeUrl = await generateQRCode(otpauthUrl);
    
    // Store the secret temporarily (will be confirmed after verification)
    await prisma.user.update({
      where: { id: userId },
      data: {
        twoFactorSecret: secret,
        twoFactorEnabled: false, // Not enabled until verified
      },
    });
    
    return NextResponse.json({
      success: true,
      qrCodeUrl,
    });
  } catch (error) {
    console.error('Error setting up 2FA:', error);
    return NextResponse.json(
      { error: 'Failed to set up two-factor authentication' },
      { status: 500 }
    );
  }
} 