import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    // Get SumSub signature from request headers
    const signature = request.headers.get('x-sumsub-signature');
    
    if (!signature) {
      return NextResponse.json(
        { error: 'Missing signature' },
        { status: 403 }
      );
    }
    
    // Get request body as raw bytes for signature verification
    const bodyBuffer = await request.arrayBuffer();
    const body = Buffer.from(bodyBuffer);
    
    // Forward webhook to backend
    const apiUrl = process.env.API_URL || 'http://localhost:8000/api/v1';
    const response = await fetch(`${apiUrl}/kyc/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-sumsub-signature': signature,
      },
      body: body,
    });
    
    if (!response.ok) {
      const error = await response.json();
      console.error('Error forwarding webhook:', error);
      return NextResponse.json(
        { error: error.detail || 'Failed to process webhook' },
        { status: response.status }
      );
    }
    
    // Return success response
    return NextResponse.json({ status: 'success' });
  } catch (error) {
    console.error('Error in KYC webhook API route:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 