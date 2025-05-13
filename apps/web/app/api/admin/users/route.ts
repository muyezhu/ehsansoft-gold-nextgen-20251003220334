import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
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

export async function GET(request: Request) {
  try {
    // Get authenticated user
    const session = await getSession();
    
    // Check if user is admin
    if (!session || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') || undefined;
    const kycStatus = searchParams.get('kycStatus') || undefined;
    const page = parseInt(searchParams.get('page') || '1', 10);
    const per = parseInt(searchParams.get('per') || '50', 10);
    const offset = (page - 1) * per;

    // Build filters for Prisma query
    const whereClause: any = {};
    
    if (search) {
      whereClause.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
      ];
    }
    
    if (status && status !== 'all') {
      whereClause.status = status;
    }
    
    if (kycStatus && kycStatus !== 'all') {
      whereClause.kycVerification = {
        status: kycStatus,
      };
    }

    // Execute query with pagination
    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where: whereClause,
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          status: true,
          createdAt: true,
          lastLogin: true,
          kycVerification: {
            select: {
              status: true,
            },
          },
        },
        skip: offset,
        take: per,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count({ where: whereClause }),
    ]);

    // Format user data for response
    const formattedUsers = users.map((user: UserResponse) => ({
      id: user.id,
      name: user.name || 'Unnamed User',
      email: user.email,
      phone: user.phone || 'N/A',
      status: user.status || 'active',
      kycStatus: user.kycVerification?.status || 'not_submitted',
      role: user.role || 'user',
      lastLogin: user.lastLogin || null,
      createdAt: user.createdAt,
    }));

    // Return paginated results
    return NextResponse.json({
      users: formattedUsers,
      total,
      page,
      per,
      totalPages: Math.ceil(total / per),
    });
    
  } catch (error) {
    console.error('Error fetching users:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
} 