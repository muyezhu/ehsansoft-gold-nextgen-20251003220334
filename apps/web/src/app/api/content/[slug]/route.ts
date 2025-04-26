import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const { slug } = params;
    
    // Get content by slug
    const content = await prisma.content.findUnique({
      where: { 
        slug,
        status: 'PUBLISHED', // Only return published content
        publishedAt: {
          lte: new Date(), // Only return content that has been published
        },
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
          },
        },
        tags: true,
        analytics: true,
      },
    });

    if (!content) {
      return NextResponse.json({ error: 'Content not found' }, { status: 404 });
    }

    // Increment the view count in ContentAnalytics
    if (content.analytics) {
      await prisma.contentAnalytics.update({
        where: { contentId: content.id },
        data: {
          views: { increment: 1 },
        },
      });
    } else {
      // Create analytics record if it doesn't exist
      await prisma.contentAnalytics.create({
        data: {
          contentId: content.id,
          views: 1,
          uniqueVisitors: 1,
          avgTimeOnPage: 0,
          bounceRate: 0,
        },
      });
    }

    return NextResponse.json(content);
  } catch (error) {
    console.error('Error fetching content:', error);
    return NextResponse.json(
      { error: 'Failed to fetch content' },
      { status: 500 }
    );
  }
} 