import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    // Parse query parameters
    const searchParams = request.nextUrl.searchParams;
    const type = searchParams.get('type');
    const tag = searchParams.get('tag');
    const limit = parseInt(searchParams.get('limit') || '10', 10);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const skip = (page - 1) * limit;
    
    // Build query conditions - only published content
    const where: any = {
      status: 'PUBLISHED',
      publishedAt: {
        lte: new Date(), // Only return content that has been published
      },
    };
    
    // Add type filter if provided
    if (type) {
      where.type = type;
    }
    
    // Add tag filter if provided
    if (tag) {
      where.tags = {
        some: {
          name: tag,
        }
      };
    }
    
    // Get content with pagination
    const [content, total] = await Promise.all([
      prisma.content.findMany({
        where,
        orderBy: {
          publishedAt: 'desc',
        },
        skip,
        take: limit,
        include: {
          author: {
            select: {
              id: true,
              name: true,
            },
          },
          tags: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      }),
      prisma.content.count({ where }),
    ]);
    
    return NextResponse.json({
      content,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching content:', error);
    return NextResponse.json(
      { error: 'Failed to fetch content' },
      { status: 500 }
    );
  }
}

// Helper function to get a single content item by slug
async function getContentBySlug(slug: string) {
  try {
    const content = await prisma.content.findUnique({
      where: { slug },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            image: true,
          },
        },
        analytics: true,
      },
    });

    if (!content) {
      return NextResponse.json(
        { error: 'Content not found' },
        { status: 404 }
      );
    }

    // If content is not published, check if user is authorized
    if (content.status !== 'PUBLISHED') {
      const session = await getSession();
      if (!session?.user) {
        return NextResponse.json(
          { error: 'Content not found' },
          { status: 404 }
        );
      }
    }

    // Increment view count
    if (content.analytics) {
      await prisma.contentAnalytics.update({
        where: { content_id: content.id },
        data: { 
          views: { increment: 1 },
          unique_visitors: { increment: 1 }, // This is simplified; ideally would check for unique visitors
        },
      });
    }

    return NextResponse.json({ data: content });
  } catch (error) {
    console.error('Error fetching content by slug:', error);
    return NextResponse.json(
      { error: 'Failed to fetch content' },
      { status: 500 }
    );
  }
} 