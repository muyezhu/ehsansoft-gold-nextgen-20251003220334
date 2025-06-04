import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { validateAdminAccess } from '@/lib/api/admin-auth';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const authResponse = await validateAdminAccess();
    if (authResponse) return authResponse;

    const user = await prisma.user.findUnique({
      where: { id: Number(params.id) },
      include: {
        profile: { select: { phoneNumber: true } },
        userRoles: { include: { role: true } },
        kyc: { select: { status: true } },
      },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        id: String(user.id),
        name: user.name,
        email: user.email,
        phone: user.profile?.phoneNumber || null,
        role: user.userRoles[0]?.role.name || null,
        status: user.is_active ? 'active' : 'suspended',
        createdAt: user.createdAt,
        lastLogin: user.lastLogin,
        kycVerification: user.kyc ? { status: user.kyc.status } : null,
      },
    });
  } catch (error) {
    console.error('Error fetching user:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch user' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const authResponse = await validateAdminAccess();
    if (authResponse) return authResponse;

    const data = await request.json();
    const role = data.role;

    const user = await prisma.user.update({
      where: { id: Number(params.id) },
      data: {
        name: data.fullName,
        email: data.email,
        is_active: data.status ? data.status === 'active' : undefined,
        profile: data.phone
          ? {
              upsert: {
                create: { fullName: data.fullName, phoneNumber: data.phone },
                update: { phoneNumber: data.phone, fullName: data.fullName },
              },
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

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const authResponse = await validateAdminAccess();
    if (authResponse) return authResponse;

    await prisma.user.delete({ where: { id: Number(params.id) } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting user:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete user' },
      { status: 500 }
    );
  }
}
