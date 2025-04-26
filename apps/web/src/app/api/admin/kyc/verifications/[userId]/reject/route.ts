import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@auth0/nextjs-auth0';
import { hasPermission } from '@/lib/auth0';
import prisma from '@/lib/prisma';

export async function POST(
  req: NextRequest,
  { params }: { params: { userId: string } }
) {
  try {
    const { userId } = params;
    const session = await getSession();
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check admin permission
    if (!hasPermission(session.user, 'admin:kyc')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Get rejection reason from request body
    const body = await req.json();
    const { rejectionReason } = body;

    if (!rejectionReason) {
      return NextResponse.json(
        { error: 'Rejection reason is required' },
        { status: 400 }
      );
    }

    // Find the verification
    const verification = await prisma.kYCVerification.findUnique({
      where: {
        user_id: userId,
      },
    });

    if (!verification) {
      return NextResponse.json(
        { error: 'Verification not found' },
        { status: 404 }
      );
    }

    // Update verification status
    const updatedVerification = await prisma.kYCVerification.update({
      where: {
        user_id: userId,
      },
      data: {
        status: 'REJECTED',
        updated_at: new Date(),
        rejection_reason: rejectionReason,
      },
    });

    // Update user's verification status
    await prisma.user.update({
      where: {
        id: userId,
      },
      data: {
        is_verified: false,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error rejecting KYC verification:', error);
    return NextResponse.json(
      { error: 'Failed to reject KYC verification' },
      { status: 500 }
    );
  }
} 