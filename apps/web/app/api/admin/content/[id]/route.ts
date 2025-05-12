import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@auth0/nextjs-auth0';
import prisma from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Check authentication and authorization
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user has admin role
    const isAdmin = session.user['https://melligold.com/roles']?.includes('admin');
    if (!isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Get content by ID
    const content = await prisma.content.findUnique({
      where: { id: params.id },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        tags: true,
        analytics: true,
      },
    });

    if (!content) {
      return NextResponse.json({ error: 'Content not found' }, { status: 404 });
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

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Check authentication and authorization
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user has admin role
    const isAdmin = session.user['https://melligold.com/roles']?.includes('admin');
    if (!isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Parse request body
    const { title, content, type, status, slug: providedSlug, tags } = await request.json();

    // Check if content exists
    const existingContent = await prisma.content.findUnique({
      where: { id: params.id },
      include: { tags: true },
    });

    if (!existingContent) {
      return NextResponse.json({ error: 'Content not found' }, { status: 404 });
    }

    // Handle slug update
    let slug = existingContent.slug;
    if (providedSlug && providedSlug !== existingContent.slug) {
      // Check if new slug already exists for another content
      const slugExists = await prisma.content.findFirst({
        where: {
          slug: providedSlug,
          id: { not: params.id },
        },
      });

      if (slugExists) {
        return NextResponse.json(
          { error: 'Slug already in use' },
          { status: 400 }
        );
      }
      
      slug = providedSlug;
    }

    // Prepare update data
    const updateData: any = {
      title: title ?? existingContent.title,
      content: content ?? existingContent.content,
      type: type ?? existingContent.type,
      slug,
    };

    // Handle status change
    if (status && status !== existingContent.status) {
      updateData.status = status;
      
      // Set publishedAt when content is published
      if (status === 'PUBLISHED' && !existingContent.publishedAt) {
        updateData.publishedAt = new Date();
      }
    }

    // Update content
    const updatedContent = await prisma.content.update({
      where: { id: params.id },
      data: {
        ...updateData,
        updatedAt: new Date(),
        // Handle tags if provided
        tags: tags ? {
          disconnect: existingContent.tags.map(tag => ({ id: tag.id })),
          connectOrCreate: tags.map((tag: string) => ({
            where: { name: tag },
            create: { name: tag },
          })),
        } : undefined,
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        tags: true,
      },
    });

    return NextResponse.json(updatedContent);
  } catch (error) {
    console.error('Error updating content:', error);
    return NextResponse.json(
      { error: 'Failed to update content' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Check authentication and authorization
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user has admin role
    const isAdmin = session.user['https://melligold.com/roles']?.includes('admin');
    if (!isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Check if content exists
    const content = await prisma.content.findUnique({
      where: { id: params.id },
    });

    if (!content) {
      return NextResponse.json({ error: 'Content not found' }, { status: 404 });
    }

    // Delete content
    await prisma.content.delete({
      where: { id: params.id },
    });

    return NextResponse.json(
      { message: 'Content deleted successfully' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error deleting content:', error);
    return NextResponse.json(
      { error: 'Failed to delete content' },
      { status: 500 }
    );
  }
} 