import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { generateMockAppeals } from '../../../../components/admin/MockDataGenerator';

export async function GET(request: NextRequest) {
  try {
    // Check authentication - this API should only be accessible by admins
    const cookieStore = cookies();
    const accessToken = cookieStore.get('auth0.access_token')?.value;
    
    if (!accessToken) {
      return NextResponse.json(
        { error: 'Unauthorized', success: false },
        { status: 401 }
      );
    }
    
    // Call backend API with appropriate token
    const apiUrl = `${process.env.API_URL}/admin/appeals`;
    
    const response = await fetch(apiUrl, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      next: { revalidate: 60 } // Cache for 60 seconds
    });
    
    if (!response.ok) {
      // If the API is not available or returns an error, handle gracefully
      if (response.status === 404 || response.status >= 500) {
        // Log the error for monitoring
        console.error(`API error: ${response.status} - ${response.statusText}`);
        
        // Fallback removed: Do not return mock data.
        // Return an error response indicating backend failure or empty data set.
        return NextResponse.json(
            { error: `Failed to fetch appeals data from backend: ${response.statusText}`, success: false, data: [] },
            { status: response.status } // Propagate the actual error status
        );
      }
      
      // For other errors (like 401, 403), pass along the error
      const errorData = await response.json().catch(() => ({ detail: response.statusText }));
      return NextResponse.json(
        { error: `Error fetching appeals data: ${errorData.detail || response.statusText}`, success: false },
        { status: response.status }
      );
    }
    
    // Return the data from the API
    const data = await response.json();
    return NextResponse.json({ // Assuming successful API response structure is { success: true, data: ... }
      success: true, // Or determine success from API response structure if different
      data: data.data // If API wraps data in a 'data' field
    });
    
  } catch (error: any) {
    console.error('Error in appeals API route:', error);
    return NextResponse.json(
      { error: 'Failed to fetch appeals data', success: false },
      { status: 500 }
    );
  }
}

// For updating an appeal
export async function PUT(request: NextRequest) {
  try {
    // Check authentication
    const cookieStore = cookies();
    const accessToken = cookieStore.get('auth0.access_token')?.value;
    
    if (!accessToken) {
      return NextResponse.json(
        { error: 'Unauthorized', success: false },
        { status: 401 }
      );
    }
    
    // Parse the request body
    const body = await request.json();
    
    if (!body.id || !body.status) {
      return NextResponse.json(
        { error: 'Missing required fields: id and status', success: false },
        { status: 400 }
      );
    }
    
    // Call backend API
    const apiUrl = `${process.env.API_URL}/admin/appeals/${body.id}`;
    
    const response = await fetch(apiUrl, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
    
    if (!response.ok) {
      return NextResponse.json(
        { error: `Error updating appeal: ${response.statusText}`, success: false },
        { status: response.status }
      );
    }
    
    // Return success response
    const data = await response.json();
    return NextResponse.json({
      success: true,
      data
    });
    
  } catch (error: any) {
    console.error('Error updating appeal:', error);
    return NextResponse.json(
      { error: 'Failed to update appeal', success: false },
      { status: 500 }
    );
  }
} 