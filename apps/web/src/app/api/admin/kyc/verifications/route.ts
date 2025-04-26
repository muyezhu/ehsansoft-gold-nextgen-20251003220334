import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@auth0/nextjs-auth0';
import { hasPermission } from '@/lib/auth0';
import prisma from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check admin permission
    if (!hasPermission(session.user, 'admin:kyc')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Fetch all KYC verifications with user information
    const verifications = await prisma.kYCVerification.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            national_id: true,
            profile_image: true,
          }
        }
      },
      orderBy: {
        created_at: 'desc'
      }
    });

    return NextResponse.json(verifications);
  } catch (error) {
    console.error('Error fetching KYC verifications:', error);
    return NextResponse.json(
      { error: 'Failed to fetch KYC verifications' },
      { status: 500 }
    );
  }
} 