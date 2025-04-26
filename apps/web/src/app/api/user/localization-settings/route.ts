import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerSession } from '~/lib/auth';
import { prisma } from '~/lib/db';

// Define validation schema for localization settings
const localizationSchema = z.object({
  language: z.string().min(2),
  dateFormat: z.string().min(2),
  timeFormat: z.enum(['12h', '24h']),
  timezone: z.string().min(2),
  currency: z.string().min(3),
  goldUnit: z.enum(['gram', 'ounce', 'mithqal', 'tola']),
  numberFormat: z.enum(['1,234.56', '1.234,56']),
});

// Default localization settings
const defaultSettings = {
  language: 'fa-IR',
  dateFormat: 'YYYY/MM/DD',
  timeFormat: '24h',
  timezone: 'Asia/Tehran',
  currency: 'IRR',
  goldUnit: 'gram',
  numberFormat: '1,234.56',
};

/**
 * GET handler for retrieving user's localization settings
 */
export async function GET() {
  try {
    // Get session and verify authentication
    const session = await getServerSession();
    if (!session || !session.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get user ID from session
    const userId = session.user.id;

    // Fetch user's localization settings from database
    const userSettings = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        localizationSettings: true,
      },
    });

    // If no settings found, return defaults
    if (!userSettings?.localizationSettings) {
      return NextResponse.json(defaultSettings);
    }

    // Return user's settings
    return NextResponse.json(userSettings.localizationSettings);
  } catch (error) {
    console.error('Error fetching localization settings:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve localization settings' },
      { status: 500 }
    );
  }
}

/**
 * PUT handler for updating user's localization settings
 */
export async function PUT(request: Request) {
  try {
    // Get session and verify authentication
    const session = await getServerSession();
    if (!session || !session.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get user ID from session
    const userId = session.user.id;

    // Parse request body
    const body = await request.json();

    // Validate input data
    const result = localizationSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json(
        { error: 'Invalid localization settings', details: result.error.errors },
        { status: 400 }
      );
    }

    // Update user's localization settings in database
    await prisma.user.update({
      where: { id: userId },
      data: {
        localizationSettings: result.data,
      },
    });

    // Return updated settings
    return NextResponse.json(result.data);
  } catch (error) {
    console.error('Error updating localization settings:', error);
    return NextResponse.json(
      { error: 'Failed to update localization settings' },
      { status: 500 }
    );
  }
} 