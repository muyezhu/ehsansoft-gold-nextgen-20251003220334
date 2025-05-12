import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { verifyTwoFactorCode } from '@/lib/auth/two-factor';

export async function POST(req: NextRequest) {
  try {
    // Get session and verify user is authenticated
    const session = await getSession();
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Get request body
    const body = await req.json();
    const { code } = body;

    if (!code) {
      return NextResponse.json(
        { error: 'Verification code is required' },
        { status: 400 }
      );
    }

    // Verify the 2FA code
    const isValid = await verifyTwoFactorCode({
      userId: session.user.id,
      code: code,
    });

    if (!isValid) {
      return NextResponse.json(
        { error: 'Invalid verification code' },
        { status: 400 }
      );
    }

    // Return success
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error verifying 2FA code:', error);
    
    return NextResponse.json(
      { error: error.message || 'Failed to verify two-factor authentication code' },
      { status: 500 }
    );
  }
}