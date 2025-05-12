import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

/**
 * GET /api/tags/[id]/content
 * Retrieves content items tagged with the specified tag
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const tagId = params.id;
    const searchParams = request.nextUrl.searchParams;
    const limit = parseInt(searchParams.get('limit') || '10', 10);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const skip = (page - 1) * limit;
    
    // Check if tag exists
    const tag = await prisma.tag.findUnique({
      where: { id: tagId },
    });
    
    if (!tag) {
      return NextResponse.json(
        { error: 'Tag not found' },
        { status: 404 }
      );
    }
    
    // Get content with the specified tag
    const [content, total] = await Promise.all([
      prisma.content.findMany({
        where: {
          tags: {
            some: {
              tagId,
            },
          },
          status: 'PUBLISHED', // Only return published content
          publishedAt: {
            lte: new Date(), // Only return content that has been published
          },
        },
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
            include: {
              tag: true,
            },
          },
        },
      }),
      prisma.content.count({
        where: {
          tags: {
            some: {
              tagId,
            },
          },
          status: 'PUBLISHED',
          publishedAt: {
            lte: new Date(),
          },
        },
      }),
    ]);
    
    return NextResponse.json({
      content,
      tag,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching content by tag:', error);
    return NextResponse.json(
      { error: 'Failed to fetch content' },
      { status: 500 }
    );
  }
} 