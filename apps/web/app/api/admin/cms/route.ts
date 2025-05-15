import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';

// GET /api/admin/cms - List content items with filtering and pagination
export async function GET(request: NextRequest) {
  try {
    // Check if user is authenticated and is an admin
    const session = await getSession();
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Parse query parameters
    const searchParams = request.nextUrl.searchParams;
    const search = searchParams.get('search') || '';
    const type = searchParams.get('type') || undefined;
    const status = searchParams.get('status') || undefined;
    const page = parseInt(searchParams.get('page') || '1');
    const perPage = parseInt(searchParams.get('per') || '10');
    const sortBy = searchParams.get('sortBy') || 'updatedAt';
    const sortOrder = searchParams.get('order') || 'desc';

    // Calculate pagination
    const skip = (page - 1) * perPage;

    // Build filters
    const filters: any = {};
    if (search) {
      filters.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { content: { contains: search, mode: 'insensitive' } },
        { tags: { hasSome: [search] } },
      ];
    }
    if (type && type !== 'all') {
      filters.type = type;
    }
    if (status && status !== 'all') {
      filters.status = status;
    }

    // Get total count for pagination
    const totalItems = await prisma.content.count({
      where: filters,
    });

    // Get content items with filters and pagination
    const items = await prisma.content.findMany({
      where: filters,
      orderBy: {
        [sortBy]: sortOrder,
      },
      skip,
      take: perPage,
      include: {
        author: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    // Format items for response
    const formattedItems = items.map((item: any) => ({
      ...item,
      authorName: item.author?.name || 'Unknown',
      // Convert dates to ISO strings for JSON serialization
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
      publishedAt: item.publishedAt?.toISOString() || null,
      scheduledAt: item.scheduledAt?.toISOString() || null,
    }));

    // Calculate total pages
    const totalPages = Math.ceil(totalItems / perPage);

    return NextResponse.json({
      items: formattedItems,
      total: totalItems,
      page,
      perPage,
      totalPages,
    });
  } catch (error) {
    console.error('Error fetching content items:', error);
    return NextResponse.json(
      { error: 'Failed to fetch content items' },
      { status: 500 }
    );
  }
}

// POST /api/admin/cms - Create a new content item
export async function POST(request: NextRequest) {
  try {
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

    // Check for duplicate slug
    const existingContent = await prisma.content.findFirst({
      where: { slug: data.slug },
    });

    if (existingContent) {
      return NextResponse.json(
        { error: `A content item with slug '${data.slug}' already exists` },
        { status: 400 }
      );
    }

    // Create content item
    const content = await prisma.content.create({
      data: {
        title: data.title,
        slug: data.slug,
        excerpt: data.excerpt || '',
        content: data.content || '',
        type: data.type,
        status: data.status || 'DRAFT',
        isPublic: data.isPublic !== undefined ? data.isPublic : true,
        tags: data.tags || [],
        featuredImage: data.featuredImage || null,
        authorId: session.user.id,
        publishedAt: data.status === 'PUBLISHED' ? new Date() : null,
        scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : null,
      },
    });

    // Get author info for response
    const author = await prisma.user.findUnique({
      where: { id: session.user.id },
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
    console.log(`User ${session.user.id} created content: ${content.id}`);

    return NextResponse.json(formattedContent);
  } catch (error) {
    console.error('Error creating content:', error);
    return NextResponse.json(
      { error: 'Failed to create content' },
      { status: 500 }
    );
  }
} 