import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { setupTwoFactorAuth } from '@/lib/auth/two-factor';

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
    const { method } = body;

    if (!method || !['APP', 'SMS'].includes(method)) {
      return NextResponse.json(
        { error: 'Invalid 2FA method. Must be APP or SMS' },
        { status: 400 }
      );
    }

    // Setup 2FA for the user
    const result = await setupTwoFactorAuth({
      userId: session.user.id,
      method: method,
    });

    // Return the setup result
    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Error setting up 2FA:', error);
    
    return NextResponse.json(
      { error: error.message || 'Failed to setup two-factor authentication' },
      { status: 500 }
    );
  }
}