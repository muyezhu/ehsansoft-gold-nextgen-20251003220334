import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { 
  TwoFactorMethod, 
  setupTwoFactorAuth 
} from '@/lib/auth/two-factor';

export async function POST(request: NextRequest) {
  try {
    // Get user from session
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }
    
    // Parse request body
    const { method } = await request.json();
    
    // Validate method
    if (!method || !Object.values(TwoFactorMethod).includes(method)) {
      return NextResponse.json(
        { error: 'Invalid 2FA method' },
        { status: 400 }
      );
    }
    
    // Setup 2FA for the user
    const result = await setupTwoFactorAuth(session.user.id, method);
    
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error setting up 2FA:', error);
    return NextResponse.json(
      { error: 'Failed to setup two-factor authentication' },
      { status: 500 }
    );
  }
} 