import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import prisma from '@/lib/prisma';

export async function POST(req: NextRequest) {
  try {
    // Check authentication and admin role
    const session = await getSession();
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get request body
    const body = await req.json();
    const { verificationId, userId, action, rejectionReason } = body;

    if (!verificationId || !userId || !action || (action === 'reject' && !rejectionReason)) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Validate that action is either 'approve' or 'reject'
    if (action !== 'approve' && action !== 'reject') {
      return NextResponse.json(
        { error: 'Invalid action. Must be either "approve" or "reject"' },
        { status: 400 }
      );
    }

    // Update the KYC verification
    const updatedVerification = await prisma.kYCVerification.update({
      where: {
        id: verificationId,
        user_id: userId,
      },
      data: {
        status: action === 'approve' ? 'VERIFIED' : 'REJECTED',
        rejection_reason: action === 'reject' ? rejectionReason : null,
        updated_at: new Date(),
      },
    });

    // If verification is successful, update user's verification status
    if (action === 'approve') {
      await prisma.user.update({
        where: {
          id: userId,
        },
        data: {
          is_verified: true,
        },
      });

      // Send verification success notification (email, SMS, etc.)
      // This would be implemented separately
    } else if (action === 'reject') {
      // Send rejection notification with reason
      // This would be implemented separately
    }

    return NextResponse.json({
      success: true,
      verificationId: updatedVerification.id,
      status: updatedVerification.status,
    });
  } catch (error) {
    console.error('Error verifying KYC:', error);
    return NextResponse.json(
      { error: 'Verification process failed', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
} 