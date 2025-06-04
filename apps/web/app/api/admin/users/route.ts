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

  const where: any = {};

  if (search) {
    where.OR = [
      { username: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
      { name: { contains: search, mode: 'insensitive' } },
    ];
  }

  if (status !== 'all') {
    where.is_active = status === 'active';
  }

  if (role !== 'all') {
    where.userRoles = {
      some: { role: { name: { equals: role, mode: 'insensitive' } } },
    };
  }

  const skip = (page - 1) * limit;

  const [total, users] = await prisma.$transaction([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      skip,
      take: limit,
      include: {
        kyc: { select: { status: true } },
        profile: { select: { phoneNumber: true } },
        userRoles: { include: { role: true } },
      },
    }),
  ]);

  const formatted = users.map(u => ({
    id: String(u.id),
    name: u.name,
    email: u.email,
    phone: u.profile?.phoneNumber || null,
    role: u.userRoles[0]?.role.name || null,
    status: u.is_active ? 'active' : 'suspended',
    createdAt: u.createdAt,
    lastLogin: u.lastLogin,
    kycVerification: u.kyc ? { status: u.kyc.status } : null,
  }));

  return NextResponse.json({
    success: true,
    data: formatted,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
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

    if (!data.username || !data.email || !data.fullName) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const user = await prisma.user.create({
      data: {
        username: data.username,
        email: data.email,
        name: data.fullName,
        is_active: true,
        profile: {
          create: {
            fullName: data.fullName,
            phoneNumber: data.phone || null,
          },
        },
      },
      include: {
        profile: true,
      },
    });

    if (data.role) {
      const role = await prisma.role.findFirst({
        where: { name: { equals: data.role, mode: 'insensitive' } },
      });
      if (role) {
        await prisma.userRole.create({
          data: { userId: user.id, roleId: role.id },
        });
      }
    }

    return NextResponse.json({
      success: true,
      data: { id: String(user.id), name: user.name, email: user.email },
      message: 'User created successfully',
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
    
    const { id, role, ...data } = await request.json();

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'User ID is required' },
        { status: 400 }
      );
    }

    const user = await prisma.user.update({
      where: { id },
      data: {
        name: data.fullName,
        email: data.email,
        is_active: data.status ? data.status === 'active' : undefined,
        profile: data.phone
          ? {
              update: { phoneNumber: data.phone },
            }
          : undefined,
      },
      include: { profile: true, userRoles: true },
    });

    if (role) {
      const current = user.userRoles[0];
      const roleRec = await prisma.role.findFirst({
        where: { name: { equals: role, mode: 'insensitive' } },
      });
      if (roleRec) {
        if (current) {
          await prisma.userRole.update({
            where: { id: current.id },
            data: { roleId: roleRec.id },
          });
        } else {
          await prisma.userRole.create({
            data: { userId: user.id, roleId: roleRec.id },
          });
        }
      }
    }

    return NextResponse.json({
      success: true,
      data: { id: String(user.id), name: user.name, email: user.email },
      message: 'User updated successfully',
    });
  } catch (error) {
    console.error('Error updating user:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update user' },
      { status: 500 }
    );
  }
}

