import { db } from '@/lib/db';
import { authOptions } from '@/lib/auth';
import { getServerSession } from 'next-auth/next';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

// Define tag schema for validation
const tagSchema = z.object({
  name: z.string().min(1).max(50),
  description: z.string().optional(),
  color: z.string().regex(/^#[0-9A-F]{6}$/i).optional(),
});

const tagUpdateSchema = z.object({
  id: z.string(),
  name: z.string().min(1).max(50).optional(),
  description: z.string().optional(),
  color: z.string().regex(/^#[0-9A-F]{6}$/i).optional(),
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('query') || '';
    
    const tags = await db.tag.findMany({
      where: {
        name: {
          contains: query,
          mode: 'insensitive'
        }
      },
      orderBy: {
        name: 'asc'
      }
    });
    
    return NextResponse.json({ tags }, { status: 200 });
  } catch (error) {
    console.error('Error fetching tags:', error);
    return NextResponse.json(
      { error: 'Failed to fetch tags' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session || !session.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    const body = await request.json();
    
    // Validate request body
    const validationResult = tagSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Invalid tag data', details: validationResult.error.format() },
        { status: 400 }
      );
    }
    
    // Check if tag already exists
    const existingTag = await db.tag.findFirst({
      where: {
        name: {
          equals: body.name,
          mode: 'insensitive'
        }
      }
    });
    
    if (existingTag) {
      return NextResponse.json(
        { error: 'A tag with this name already exists' },
        { status: 409 }
      );
    }
    
    const tag = await db.tag.create({
      data: {
        name: body.name,
        description: body.description,
        color: body.color || '#3B82F6', // Default blue color
        createdById: session.user.id
      }
    });
    
    return NextResponse.json({ tag }, { status: 201 });
  } catch (error) {
    console.error('Error creating tag:', error);
    return NextResponse.json(
      { error: 'Failed to create tag' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session || !session.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    const body = await request.json();
    
    // Validate request body
    const validationResult = tagUpdateSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Invalid tag data', details: validationResult.error.format() },
        { status: 400 }
      );
    }
    
    // Check if tag exists
    const existingTag = await db.tag.findUnique({
      where: {
        id: body.id,
      }
    });
    
    if (!existingTag) {
      return NextResponse.json(
        { error: 'Tag not found' },
        { status: 404 }
      );
    }
    
    // Check if updated name conflicts with another tag
    if (body.name && body.name !== existingTag.name) {
      const conflictingTag = await db.tag.findFirst({
        where: {
          name: {
            equals: body.name,
            mode: 'insensitive'
          },
          id: {
            not: body.id
          }
        }
      });
      
      if (conflictingTag) {
        return NextResponse.json(
          { error: 'A tag with this name already exists' },
          { status: 409 }
        );
      }
    }
    
    const updatedTag = await db.tag.update({
      where: {
        id: body.id,
      },
      data: {
        name: body.name,
        description: body.description,
        color: body.color,
        updatedAt: new Date(),
      }
    });
    
    return NextResponse.json({ tag: updatedTag }, { status: 200 });
  } catch (error) {
    console.error('Error updating tag:', error);
    return NextResponse.json(
      { error: 'Failed to update tag' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session || !session.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return NextResponse.json(
        { error: 'Tag ID is required' },
        { status: 400 }
      );
    }
    
    // Check if tag exists
    const existingTag = await db.tag.findUnique({
      where: {
        id: id,
      }
    });
    
    if (!existingTag) {
      return NextResponse.json(
        { error: 'Tag not found' },
        { status: 404 }
      );
    }
    
    // Check if tag is in use
    const contentTagsCount = await db.contentTag.count({
      where: {
        tagId: id,
      }
    });
    
    if (contentTagsCount > 0) {
      return NextResponse.json(
        { error: 'Cannot delete a tag that is in use', usageCount: contentTagsCount },
        { status: 409 }
      );
    }
    
    await db.tag.delete({
      where: {
        id: id,
      }
    });
    
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('Error deleting tag:', error);
    return NextResponse.json(
      { error: 'Failed to delete tag' },
      { status: 500 }
    );
  }
} 