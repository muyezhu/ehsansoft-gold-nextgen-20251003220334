import { NextResponse } from 'next/server';
import { validateAdminAccess } from '@/lib/api/admin-auth';
import prisma from '@/lib/prisma';

interface UserResponse {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  role: string | null;
  status: string | null;
  createdAt: Date;
  lastLogin: Date | null;
  kycVerification: {
    status: string;
  } | null;
}

// Define user types
interface User {
  id: string;
  username: string;
  email: string;
  fullName: string;
  role: 'user' | 'admin' | 'support';
  status: 'active' | 'suspended' | 'pending';
  createdAt: string;
  lastLogin: string | null;
  kycVerified: boolean;
  goldBalance: number; // in grams
  irtBalance: number; // in IRR
}

export async function GET(request: Request) {
  try {
    // Check admin authentication
    const authResponse = await validateAdminAccess();
    if (authResponse) return authResponse;

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '10', 10);
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') || 'all';
    const role = searchParams.get('role') || 'all';
    
    // Generate mock users data (in a real app, this would be a database query)
    const allUsers = generateMockUsers(100);
    
    // Apply filters
    let filteredUsers = [...allUsers];
    
    // Search filter
    if (search) {
      const searchLower = search.toLowerCase();
      filteredUsers = filteredUsers.filter(user => 
        user.username.toLowerCase().includes(searchLower) ||
        user.email.toLowerCase().includes(searchLower) ||
        user.fullName.toLowerCase().includes(searchLower)
      );
    }
    
    // Status filter
    if (status !== 'all') {
      filteredUsers = filteredUsers.filter(user => user.status === status);
    }
    
    // Role filter
    if (role !== 'all') {
      filteredUsers = filteredUsers.filter(user => user.role === role);
    }
    
    // Apply pagination
    const offset = (page - 1) * limit;
    const paginatedUsers = filteredUsers.slice(offset, offset + limit);
    const total = filteredUsers.length;
    
    return NextResponse.json({
      success: true,
      data: paginatedUsers,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch users' },
      { status: 500 }
    );
  }
}

// POST endpoint - Create a new user
export async function POST(request: Request) {
  try {
    // Check admin authentication
    const authResponse = await validateAdminAccess();
    if (authResponse) return authResponse;
    
    const data = await request.json();
    
    // Validate required fields
    if (!data.username || !data.email || !data.fullName) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
        { status: 400 }
      );
    }
    
    // Generate mock user ID and creation date
    const newUser = {
      id: `USR-${Date.now()}`,
      username: data.username,
      email: data.email,
      fullName: data.fullName,
      role: data.role || 'user',
      status: 'active',
      createdAt: new Date().toISOString(),
      lastLogin: null,
      kycVerified: false,
      goldBalance: 0,
      irtBalance: 0,
      ...data
    };
    
    return NextResponse.json({
      success: true,
      data: newUser,
      message: 'User created successfully'
    });
  } catch (error) {
    console.error('Error creating user:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create user' },
      { status: 500 }
    );
  }
}

// PUT endpoint - Update user details or status
export async function PUT(request: Request) {
  try {
    // Check admin authentication
    const authResponse = await validateAdminAccess();
    if (authResponse) return authResponse;
    
    const { id, ...data } = await request.json();
    
    if (!id) {
      return NextResponse.json(
        { success: false, error: 'User ID is required' },
        { status: 400 }
      );
    }
    
    // In a real application, this would update the user in the database
    // For this demo, we'll just return success with the updated data
    
    return NextResponse.json({
      success: true,
      data: {
        id,
        ...data,
        updatedAt: new Date().toISOString()
      },
      message: 'User updated successfully'
    });
  } catch (error) {
    console.error('Error updating user:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update user' },
      { status: 500 }
    );
  }
}

// Helper function to generate mock users
function generateMockUsers(count: number): User[] {
  const roles = ['user', 'admin', 'support'];
  const statuses = ['active', 'suspended', 'pending'];
  const users: User[] = [];
  
  for (let i = 0; i < count; i++) {
    const randomNum = Math.floor(Math.random() * 1000);
    const isAdmin = i < 5; // Make first 5 users admins for testing
    
    const user: User = {
      id: `USR-${10000 + i}`,
      username: `user${randomNum}`,
      email: `user${randomNum}@example.com`,
      fullName: `User ${randomNum}`,
      role: isAdmin ? 'admin' : (Math.random() > 0.95 ? 'support' : 'user') as 'user' | 'admin' | 'support',
      status: Math.random() > 0.9 ? 
        (Math.random() > 0.5 ? 'suspended' : 'pending') : 
        'active' as 'active' | 'suspended' | 'pending',
      createdAt: new Date(Date.now() - Math.floor(Math.random() * 90) * 24 * 60 * 60 * 1000).toISOString(),
      lastLogin: Math.random() > 0.2 ? 
        new Date(Date.now() - Math.floor(Math.random() * 10) * 24 * 60 * 60 * 1000).toISOString() : 
        null,
      kycVerified: Math.random() > 0.3,
      goldBalance: parseFloat((Math.random() * 10).toFixed(4)),
      irtBalance: Math.floor(Math.random() * 100000000)
    };
    
    users.push(user);
  }
  
  return users;
} 