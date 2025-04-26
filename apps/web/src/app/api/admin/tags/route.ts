import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getSession } from '@auth0/nextjs-auth0';
import { z } from 'zod';

// Ensure user is authenticated and has admin role
async function checkAdminAuth() {
  const session = await getSession();
  if (!session?.user) {
    return { authorized: false, status: 401, message: 'Unauthorized' };
  }

  // Check for admin role
  const isAdmin = session.user['https://melligold.com/roles']?.includes('admin');
  if (!isAdmin) {
    return { authorized: false, status: 403, message: 'Forbidden' };
  }

  return { authorized: true, userId: session.user.sub };
}

// Schema for bulk tag operations
const bulkTagSchema = z.object({
  operation: z.enum(['delete', 'update']),
  tagIds: z.array(z.string()),
  data: z.record(z.any()).optional(),
});

/**
 * GET /api/admin/tags
 * Get all tags for admin management
 */
export async function GET(request: NextRequest) {
  try {
    const authCheck = await checkAdminAuth();
    if (!authCheck.authorized) {
      return NextResponse.json(
        { error: authCheck.message },
        { status: authCheck.status }
      );
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get('query') || '';
    const includeUsage = searchParams.get('includeUsage') === 'true';
    
    // Base query
    const baseQuery = {
      where: query ? {
        name: {
          contains: query,
          mode: 'insensitive',
        },
      } : undefined,
      orderBy: {
        name: 'asc',
      },
    };
    
    // Get tags with optional usage count
    let tags;
    
    if (includeUsage) {
      tags = await prisma.tag.findMany({
        ...baseQuery,
        select: {
          id: true,
          name: true,
          description: true,
          color: true,
          createdAt: true,
          updatedAt: true,
          createdById: true,
          _count: {
            select: {
              contents: true,
            },
          },
        },
      });
      
      // Transform to add count property
      tags = tags.map(tag => ({
        id: tag.id,
        name: tag.name,
        description: tag.description,
        color: tag.color,
        createdAt: tag.createdAt,
        updatedAt: tag.updatedAt,
        createdById: tag.createdById,
        count: tag._count.contents,
      }));
    } else {
      tags = await prisma.tag.findMany(baseQuery);
    }
    
    return NextResponse.json({ tags }, { status: 200 });
  } catch (error) {
    console.error('Error fetching tags for admin:', error);
    return NextResponse.json(
      { error: 'Failed to fetch tags' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/tags/bulk
 * Bulk operations on tags (delete, update)
 */
export async function POST(request: NextRequest) {
  try {
    const authCheck = await checkAdminAuth();
    if (!authCheck.authorized) {
      return NextResponse.json(
        { error: authCheck.message },
        { status: authCheck.status }
      );
    }
    
    const body = await request.json();
    
    // Validate the request body
    const validationResult = bulkTagSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Invalid request data', details: validationResult.error.format() },
        { status: 400 }
      );
    }
    
    const { operation, tagIds, data } = body;
    
    // Handle different operations
    switch (operation) {
      case 'delete':
        // Check if any tags are in use
        const tagsInUse = await prisma.contentTag.findMany({
          where: {
            tagId: {
              in: tagIds,
            },
          },
          select: {
            tagId: true,
          },
        });
        
        if (tagsInUse.length > 0) {
          const inUseIds = [...new Set(tagsInUse.map(t => t.tagId))];
          return NextResponse.json(
            { 
              error: 'Some tags are in use and cannot be deleted',
              tagsInUse: inUseIds
            },
            { status: 409 }
          );
        }
        
        // Delete tags that are not in use
        const deleteResult = await prisma.tag.deleteMany({
          where: {
            id: {
              in: tagIds,
            },
          },
        });
        
        return NextResponse.json({
          success: true,
          deleted: deleteResult.count,
        });
        
      case 'update':
        if (!data) {
          return NextResponse.json(
            { error: 'Data is required for update operation' },
            { status: 400 }
          );
        }
        
        // Update tags with the provided data
        const updatePromises = tagIds.map(id => 
          prisma.tag.update({
            where: { id },
            data: {
              ...data,
              updatedAt: new Date(),
            },
          })
        );
        
        const updateResults = await Promise.allSettled(updatePromises);
        
        // Count successful and failed updates
        const successful = updateResults.filter(r => r.status === 'fulfilled').length;
        const failed = updateResults.filter(r => r.status === 'rejected').length;
        
        return NextResponse.json({
          success: true,
          updated: successful,
          failed,
        });
        
      default:
        return NextResponse.json(
          { error: 'Unsupported operation' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('Error performing bulk tag operation:', error);
    return NextResponse.json(
      { error: 'Failed to perform operation on tags' },
      { status: 500 }
    );
  }
} 