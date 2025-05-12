import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';

/**
 * GET /api/tags/[id]
 * Get a tag by its ID
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const tagId = params.id;
    
    // Check if special parameter is provided for popular tags
    if (tagId === 'popular') {
      const searchParams = request.nextUrl.searchParams;
      const limit = parseInt(searchParams.get('limit') || '10', 10);
      
      const tagsWithCount = await prisma.tag.findMany({
        select: {
          id: true,
          name: true,
          color: true,
          description: true,
          createdAt: true,
          updatedAt: true,
          createdById: true,
          _count: {
            select: {
              contents: true,
            },
          },
        },
        orderBy: {
          contents: {
            _count: 'desc',
          },
        },
        take: limit,
      });
      
      const formattedTags = tagsWithCount.map((tag: any) => ({
        id: tag.id,
        name: tag.name,
        color: tag.color,
        description: tag.description,
        createdAt: tag.createdAt,
        updatedAt: tag.updatedAt,
        createdById: tag.createdById,
        count: tag._count.contents,
      }));
      
      return NextResponse.json({ tags: formattedTags }, { status: 200 });
    }
    
    // Get tag by ID
    const tag = await prisma.tag.findUnique({
      where: { id: tagId },
    });
    
    if (!tag) {
      return NextResponse.json({ error: 'Tag not found' }, { status: 404 });
    }
    
    return NextResponse.json({ tag }, { status: 200 });
  } catch (error) {
    console.error('Error fetching tag:', error);
    return NextResponse.json(
      { error: 'Failed to fetch tag' },
      { status: 500 }
    );
  }
} 