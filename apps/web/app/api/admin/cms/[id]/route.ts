import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';

// GET /api/admin/cms/[id] - Get a single content item
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const id = params.id;

    // Check if user is authenticated and is an admin
    const session = await getSession();
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get content item by ID
    const content = await prisma.content.findUnique({
      where: { id },
      include: {
        author: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!content) {
      return NextResponse.json({ error: 'Content not found' }, { status: 404 });
    }

    // Format response
    const formattedContent = {
      ...content,
      authorName: content.author?.name || 'Unknown',
      // Convert dates to ISO strings for JSON serialization
      createdAt: content.createdAt.toISOString(),
      updatedAt: content.updatedAt.toISOString(),
      publishedAt: content.publishedAt?.toISOString() || null,
      scheduledAt: content.scheduledAt?.toISOString() || null,
    };

    return NextResponse.json(formattedContent);
  } catch (error) {
    console.error('Error fetching content:', error);
    return NextResponse.json(
      { error: 'Failed to fetch content' },
      { status: 500 }
    );
  }
}

// PUT /api/admin/cms/[id] - Update a content item
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const id = params.id;

    // Check if user is authenticated and is an admin
    const session = await getSession();
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Parse request body
    const data = await request.json();

    // Validate required fields
    if (!data.title || !data.slug || !data.type) {
      return NextResponse.json(
        { error: 'Title, slug, and type are required' },
        { status: 400 }
      );
    }

    // Check for duplicate slug (but ignore the current item)
    const existingContent = await prisma.content.findFirst({
      where: {
        slug: data.slug,
        id: { not: id },
      },
    });

    if (existingContent) {
      return NextResponse.json(
        { error: `A different content item with slug '${data.slug}' already exists` },
        { status: 400 }
      );
    }

    // Update content item
    const content = await prisma.content.update({
      where: { id },
      data: {
        title: data.title,
        slug: data.slug,
        excerpt: data.excerpt || '',
        content: data.content || '',
        type: data.type,
        status: data.status,
        isPublic: data.isPublic !== undefined ? data.isPublic : true,
        tags: data.tags || [],
        featuredImage: data.featuredImage,
        publishedAt: data.status === 'PUBLISHED' && !data.publishedAt ? new Date() : data.publishedAt,
        scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : null,
      },
    });

    // Get author info for response
    const author = await prisma.user.findUnique({
      where: { id: content.authorId },
      select: { name: true },
    });

    // Format response
    const formattedContent = {
      ...content,
      authorName: author?.name || 'Unknown',
      // Convert dates to ISO strings for JSON serialization
      createdAt: content.createdAt.toISOString(),
      updatedAt: content.updatedAt.toISOString(),
      publishedAt: content.publishedAt?.toISOString() || null,
      scheduledAt: content.scheduledAt?.toISOString() || null,
    };

    // Log audit event
    console.log(`User ${session.user.id} updated content: ${content.id}`);

    return NextResponse.json(formattedContent);
  } catch (error) {
    console.error('Error updating content:', error);
    return NextResponse.json(
      { error: 'Failed to update content' },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/cms/[id] - Delete a content item
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const id = params.id;

    // Check if user is authenticated and is an admin
    const session = await getSession();
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if content exists
    const contentExists = await prisma.content.findUnique({
      where: { id },
    });

    if (!contentExists) {
      return NextResponse.json({ error: 'Content not found' }, { status: 404 });
    }

    // Delete content
    await prisma.content.delete({
      where: { id },
    });

    // Log audit event
    console.log(`User ${session.user.id} deleted content: ${id}`);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting content:', error);
    return NextResponse.json(
      { error: 'Failed to delete content' },
      { status: 500 }
    );
  }
} 