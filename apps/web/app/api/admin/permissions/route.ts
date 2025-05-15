import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getToken } from '@/lib/auth0';
import { APIError } from '@/lib/error';

const API_URL = process.env.API_BASE_URL || 'http://localhost:8000/api/v1';

// GET route to fetch all permissions
export async function GET(request: Request) {
  try {
    // Get authenticated user session and token
    const session = await getSession();
    const token = await getToken();
    
    // Check if user is admin
    if (!session || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const res = await fetch(`${API_URL}/admin/permissions`, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
    });
    
    if (!res.ok) {
      const error = await res.json();
      throw new APIError(res.status, error.detail || 'Failed to fetch permissions');
    }
    
    const data = await res.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error fetching permissions:', error);
    
    if (error instanceof APIError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to fetch permissions' },
      { status: 500 }
    );
  }
} 