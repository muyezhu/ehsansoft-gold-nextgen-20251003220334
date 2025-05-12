import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@auth0/nextjs-auth0';
import prisma from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.sub;

    // Find user's KYC verification
    const verification = await prisma.kYCVerification.findUnique({
      where: {
        user_id: userId,
      },
    });

    if (!verification) {
      return NextResponse.json({
        status: 'NOT_SUBMITTED',
      });
    }

    return NextResponse.json({
      status: verification.status,
      rejection_reason: verification.rejection_reason,
      last_updated: verification.updated_at,
    });
  } catch (error) {
    console.error('Error fetching KYC status:', error);
    return NextResponse.json(
      { error: 'Failed to fetch KYC status' },
      { status: 500 }
    );
  }
} 