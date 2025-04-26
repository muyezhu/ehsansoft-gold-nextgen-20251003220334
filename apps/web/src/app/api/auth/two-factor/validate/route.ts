import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { validateTwoFactorLogin } from '@/lib/auth/two-factor';
import { cookies } from 'next/headers';
import { getSessionToken, createSession } from '@/lib/auth/session';

// Validate 2FA code during login
export async function POST(request: NextRequest) {
  try {
    const { code, userId, remember = false } = await request.json();
    
    if (!code || !userId) {
      return NextResponse.json(
        { error: 'Verification code and user ID are required' }, 
        { status: 400 }
      );
    }
    
    // Validate the 2FA code
    const isValid = await validateTwoFactorLogin(userId, code);
    
    if (!isValid) {
      return NextResponse.json(
        { error: 'Invalid verification code' }, 
        { status: 400 }
      );
    }
    
    // Get the user
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        image: true
      }
    });
    
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' }, 
        { status: 404 }
      );
    }
    
    // Create a session for the user
    const session = await createSession({
      userId: user.id,
      expires: remember 
        ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
        : new Date(Date.now() + 24 * 60 * 60 * 1000),     // 1 day
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          image: user.image
        }
      }
    });
    
    // Set the session cookie
    const cookieStore = cookies();
    cookieStore.set({
      name: 'session',
      value: session.token,
      httpOnly: true,
      path: '/',
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      expires: session.expires
    });
    
    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        image: user.image
      }
    });
  } catch (error: any) {
    console.error('Error validating 2FA code:', error);
    
    return NextResponse.json(
      { error: error.message || 'Failed to validate two-factor authentication' }, 
      { status: 500 }
    );
  }
} 