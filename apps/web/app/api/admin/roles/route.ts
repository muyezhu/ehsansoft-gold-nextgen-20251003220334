import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getToken } from '@/lib/auth0';
import { APIError } from '@/lib/error';

const API_URL = process.env.API_BASE_URL || 'http://localhost:8000/api/v1';

// GET route to fetch all roles
export async function GET(request: Request) {
  try {
    // Get authenticated user session and token
    const session = await getSession();
    const token = await getToken();
    
    // Check if user is admin
    if (!session || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const res = await fetch(`${API_URL}/admin/roles`, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
    });
    
    if (!res.ok) {
      const error = await res.json();
      throw new APIError(res.status, error.detail || 'Failed to fetch roles');
    }
    
    const data = await res.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error fetching roles:', error);
    
    if (error instanceof APIError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to fetch roles' },
      { status: 500 }
    );
  }
}

// POST route to create a new role
export async function POST(request: Request) {
  try {
    // Get authenticated user session and token
    const session = await getSession();
    const token = await getToken();
    
    // Check if user is admin
    if (!session || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const body = await request.json();
    
    const res = await fetch(`${API_URL}/admin/roles`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(body)
    });
    
    if (!res.ok) {
      const error = await res.json();
      throw new APIError(res.status, error.detail || 'Failed to create role');
    }
    
    const data = await res.json();
    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    console.error('Error creating role:', error);
    
    if (error instanceof APIError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to create role' },
      { status: 500 }
    );
  }
} 