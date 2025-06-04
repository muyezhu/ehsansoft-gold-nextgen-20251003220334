import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';
import { AccountDeletionStatus } from '@prisma/client';

/**
 * GET /api/user/account
 * Retrieve the current account deletion request for the authenticated user
 */
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json(
      { error: 'Authentication required' },
      { status: 401 }
    );
  }

  const userId = session.user.id;

  const request = await prisma.accountDeletionRequest.findFirst({
    where: { userId },
    orderBy: { requestedAt: 'desc' },
  });

  if (!request) {
    return NextResponse.json({ request: null });
  }

  return NextResponse.json({ request });
}

/**
 * DELETE /api/user/account
 * Request account deletion for the authenticated user
 */
export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }
    
    const userId = session.user.id;
    
    // Get user data
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
      }
    });
    
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }
    
    // Check if a request already exists
    const existing = await prisma.accountDeletionRequest.findFirst({
      where: { userId, status: AccountDeletionStatus.PENDING },
      orderBy: { requestedAt: 'desc' },
    });

    if (existing) {
      return NextResponse.json(
        {
          error: 'Account deletion request already exists',
          data: { requestId: existing.id, status: existing.status },
        },
        { status: 400 }
      );
    }

    // Create an account deletion request
    // In a real application, we would usually:
    // 1. Mark the account for deletion rather than immediately deleting it
    // 2. Schedule deletion for a future date (e.g., 30 days)
    // 3. Send confirmation email with option to cancel deletion
    // 4. Anonymize user data on deletion date if request wasn't canceled

    const deletionRequest = await prisma.accountDeletionRequest.create({
      data: {
        userId,
        status: AccountDeletionStatus.PENDING,
        requestedAt: new Date(),
        scheduledDeletionDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
      }
    });
    
    // Log the account deletion request
    await prisma.auditLog.create({
      data: {
        userId,
        action: 'ACCOUNT_DELETION_REQUESTED',
        resource: 'user',
        resourceId: userId,
        metadata: {
          deletionRequestId: deletionRequest.id
        }
      }
    });
    
    // In a real implementation, this would:
    // 1. Send an email to the user confirming the deletion request
    // 2. Provide instructions on how to cancel the deletion if needed
    // 3. Set up a scheduled job to handle the actual deletion
    
    return NextResponse.json({
      success: true,
      message: 'Account deletion request received successfully',
      data: {
        requestId: deletionRequest.id,
        status: AccountDeletionStatus.PENDING,
        scheduledDeletionDate: deletionRequest.scheduledDeletionDate
      }
    });
  } catch (error) {
    console.error('Error requesting account deletion:', error);
    return NextResponse.json(
      { error: 'Failed to initiate account deletion' },
      { status: 500 }
    );
  }
} 