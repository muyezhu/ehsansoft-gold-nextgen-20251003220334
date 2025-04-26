import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

// Define privacy schema to match the frontend form
const privacySchema = z.object({
  profileVisibility: z.enum(['public', 'private', 'contacts']),
  activityTracking: z.object({
    allowAnalytics: z.boolean(),
    allowProfiling: z.boolean(),
    allowTargetedAds: z.boolean(),
    allowCookies: z.boolean(),
  }),
  dataSharing: z.object({
    shareWithPartners: z.boolean(),
    shareForResearch: z.boolean(),
    shareTransactionHistory: z.boolean(),
  }),
  dataRetention: z.enum(['delete_after_1_year', 'delete_after_3_years', 'retain_indefinitely']),
});

// Default privacy settings
const defaultPrivacySettings = {
  profileVisibility: 'private',
  activityTracking: {
    allowAnalytics: true,
    allowProfiling: false,
    allowTargetedAds: false,
    allowCookies: true,
  },
  dataSharing: {
    shareWithPartners: false,
    shareForResearch: true,
    shareTransactionHistory: false,
  },
  dataRetention: 'delete_after_3_years',
};

/**
 * GET /api/user/privacy-settings
 * Get privacy settings for the authenticated user
 */
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }
    
    const userId = session.user.id;
    
    // Get user's privacy settings
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { 
        privacySettings: true 
      }
    });
    
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }
    
    // If user has no privacy settings, return default settings
    if (!user.privacySettings) {
      // Save default settings for the user
      await prisma.user.update({
        where: { id: userId },
        data: {
          privacySettings: defaultPrivacySettings
        }
      });
      
      return NextResponse.json(defaultPrivacySettings);
    }
    
    // Return user's privacy settings
    return NextResponse.json(user.privacySettings);
  } catch (error) {
    console.error('Error fetching privacy settings:', error);
    return NextResponse.json(
      { error: 'Failed to fetch privacy settings' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/user/privacy-settings
 * Update privacy settings for the authenticated user
 */
export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }
    
    const userId = session.user.id;
    const data = await req.json();
    
    // Validate request body
    const validationResult = privacySchema.safeParse(data);
    if (!validationResult.success) {
      return NextResponse.json(
        { 
          error: 'Invalid privacy settings format',
          details: validationResult.error.format()
        },
        { status: 400 }
      );
    }
    
    const privacySettings = validationResult.data;
    
    // Update user's privacy settings
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        privacySettings: privacySettings
      },
      select: {
        privacySettings: true
      }
    });
    
    // Create an audit log entry for the privacy settings change
    await prisma.auditLog.create({
      data: {
        userId,
        action: 'PRIVACY_SETTINGS_UPDATED',
        resource: 'user',
        resourceId: userId,
        metadata: {
          privacySettings: privacySettings
        }
      }
    });
    
    return NextResponse.json({
      success: true,
      message: 'Privacy settings updated successfully',
      data: updatedUser.privacySettings
    });
  } catch (error) {
    console.error('Error updating privacy settings:', error);
    return NextResponse.json(
      { error: 'Failed to update privacy settings' },
      { status: 500 }
    );
  }
} 