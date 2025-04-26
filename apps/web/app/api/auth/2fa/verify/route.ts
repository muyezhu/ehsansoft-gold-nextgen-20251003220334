import { NextRequest, NextResponse } from 'next/server';
import { twoFactorService } from '../../../../../lib/services/twoFactorService';
import { getSession } from '@auth0/nextjs-auth0/edge';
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
    const { token, method = 'APP' } = body;
    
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
        twoFactorSecret: true, 
        tempTwoFactorSecret: true 
      }
    });
    
    if (!dbUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    let ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown';
    if (Array.isArray(ip)) {
      ip = ip[0];
    }
    
    const userAgent = req.headers.get('user-agent') || 'unknown';
    
    // Verify the token against the stored secret
    const secret = dbUser.twoFactorEnabled
      ? dbUser.twoFactorSecret
      : dbUser.tempTwoFactorSecret;
    
    if (!secret) {
      return NextResponse.json(
        { error: 'Two-factor setup not initiated' },
        { status: 400 }
      );
    }
    
    // Verify token
    const isValid = twoFactorService.verifyToken(secret, token);
    
    // Log the attempt
    await twoFactorService.logAuthAttempt(dbUser.id, ip as string, userAgent, isValid);
    
    if (!isValid) {
      return NextResponse.json(
        { error: 'Invalid verification token' },
        { status: 400 }
      );
    }
    
    // If 2FA is not enabled yet, enable it
    if (!dbUser.twoFactorEnabled) {
      const recoveryCodes = await twoFactorService.enableTwoFactor(dbUser.id, secret, method);
      
      return NextResponse.json({
        success: true,
        message: 'Two-factor authentication enabled successfully',
        recoveryCodes
      });
    }
    
    // Update last verified timestamp
    await prisma.user.update({
      where: { id: dbUser.id },
      data: { twoFactorLastVerified: new Date() }
    });
    
    return NextResponse.json({
      success: true,
      message: 'Verification successful'
    });
    
  } catch (error) {
    console.error('Error verifying 2FA token:', error);
    return NextResponse.json(
      { error: 'Failed to verify token' },
      { status: 500 }
    );
  }
} 