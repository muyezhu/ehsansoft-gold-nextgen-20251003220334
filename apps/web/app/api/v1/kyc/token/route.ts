import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import * as crypto from 'crypto';

// SumSub API configuration
const SUMSUB_APP_TOKEN = process.env.SUMSUB_APP_TOKEN || '';
const SUMSUB_SECRET_KEY = process.env.SUMSUB_SECRET_KEY || '';
const SUMSUB_API_URL = process.env.SUMSUB_API_URL || 'https://api.sumsub.com';

// Token validity duration (5 minutes)
const TOKEN_EXPIRES_IN_SECONDS = 5 * 60;

export async function GET(req: NextRequest) {
  try {
    // Get the authenticated user
    const session = await getServerSession();
    
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const userId = session.user.id || session.user.email;
    
    if (!userId) {
      return NextResponse.json({ error: 'User ID not found' }, { status: 400 });
    }
    
    // Generate a SumSub access token
    const expiresAt = Math.floor(Date.now() / 1000) + TOKEN_EXPIRES_IN_SECONDS;
    const token = await generateSumSubToken(userId.toString(), expiresAt);
    
    return NextResponse.json({
      token,
      expiresAt: expiresAt * 1000 // Convert to milliseconds for client-side
    });
  } catch (error) {
    console.error('Error generating SumSub token:', error);
    return NextResponse.json(
      { error: 'Failed to generate verification token' },
      { status: 500 }
    );
  }
}

/**
 * Generate a SumSub access token for the WebSDK
 */
async function generateSumSubToken(userId: string, expiresAt: number): Promise<string> {
  try {
    // Ensure required environment variables are set
    if (!SUMSUB_APP_TOKEN || !SUMSUB_SECRET_KEY) {
      throw new Error('SumSub configuration is missing');
    }
    
    // Create the token URL
    const tokenUrl = `${SUMSUB_API_URL}/resources/accessTokens?userId=${encodeURIComponent(userId)}&ttlInSecs=${TOKEN_EXPIRES_IN_SECONDS}`;
    
    // Generate the signature
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = crypto
      .createHmac('sha256', SUMSUB_SECRET_KEY)
      .update(`${timestamp}POST${tokenUrl}`)
      .digest('hex');
    
    // Make the request to SumSub API
    const response = await fetch(tokenUrl, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'X-App-Token': SUMSUB_APP_TOKEN,
        'X-App-Access-Sig': signature,
        'X-App-Access-Ts': timestamp.toString()
      }
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`SumSub API error: ${JSON.stringify(errorData)}`);
    }
    
    const data = await response.json();
    return data.token;
  } catch (error) {
    console.error('Error generating SumSub token:', error);
    throw new Error('Failed to generate SumSub token');
  }
} 