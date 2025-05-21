import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

// Use the new route segment config
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

async function getAccessToken() {
  // Try to get token from session cookie
  const cookieStore = cookies();
  const sessionCookie = cookieStore.get('next-auth.session-token');
  
  if (!sessionCookie) {
    return null;
  }
  
  // This is a simplified approach - in a real app you'd decode the session
  // or use a proper auth library function to get the token
  return 'session-token-placeholder';
}

export async function POST(request: NextRequest) {
  try {
    // Get access token
    const token = await getAccessToken();
    
    if (!token) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    // Parse form data
    const formData = await request.formData();
    
    // Validate required fields
    const documentType = formData.get('documentType');
    const documentFront = formData.get('documentFront');
    const selfie = formData.get('selfie');
    
    if (!documentType || !documentFront || !selfie) {
      return NextResponse.json(
        { success: false, message: 'Missing required files' },
        { status: 400 }
      );
    }
    
    // Check if files are of correct type
    if (!(documentFront instanceof File) || !(selfie instanceof File)) {
      return NextResponse.json(
        { success: false, message: 'Invalid file format' },
        { status: 400 }
      );
    }
    
    // Optional document back for ID cards and driver licenses
    const documentBack = formData.get('documentBack');
    
    // Create new form data to forward to backend
    const backendFormData = new FormData();
    backendFormData.append('document_type', documentType as string);
    backendFormData.append('document_front', documentFront);
    if (documentBack instanceof File) {
      backendFormData.append('document_back', documentBack);
    }
    backendFormData.append('selfie', selfie);
    
    // Send to backend API
    const apiUrl = `${process.env.API_URL || 'http://localhost:8000/api/v1'}/kyc/documents`;
    
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: backendFormData,
    });
    
    const responseData = await response.json();
    
    if (!response.ok) {
      return NextResponse.json(
        { 
          success: false, 
          message: responseData.detail || 'Failed to upload documents' 
        },
        { status: response.status }
      );
    }
    
    return NextResponse.json({
      success: true,
      message: 'Documents uploaded successfully',
      verification_id: responseData.verification_id || null,
    });
  } catch (error: any) {
    console.error('Error uploading KYC documents:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
} 