import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';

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
    
    // Call the backend API to get the user's KYC verification status
    const backendUrl = process.env.BACKEND_API_URL || 'http://localhost:8000';
    const response = await fetch(`${backendUrl}/api/v1/kyc/status`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${session.accessToken || ''}`
      }
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      return NextResponse.json(
        { error: errorData.detail || 'Failed to get verification status' },
        { status: response.status }
      );
    }
    
    const data = await response.json();
    
    // Format the response for the client
    return NextResponse.json({
      status: data.status || 'NOT_SUBMITTED',
      rejection_reason: data.rejection_reason,
      updated_at: data.updated_at,
      applicant_id: data.applicant_id,
      level: data.level
    });
  } catch (error) {
    console.error('Error getting KYC verification status:', error);
    return NextResponse.json(
      { error: 'Failed to get verification status' },
      { status: 500 }
    );
  }
} 