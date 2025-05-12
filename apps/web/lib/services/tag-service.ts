import { prisma } from '@/lib/db';

export interface Tag {
  id: string;
  name: string;
  description?: string | null;
  color?: string | null;
  createdAt: Date;
  updatedAt: Date;
  createdById?: string | null;
}

export interface CreateTagInput {
  name: string;
  description?: string;
  color?: string;
}

export interface UpdateTagInput {
  id: string;
  name?: string;
  description?: string;
  color?: string;
}

/**
 * Tag service provides functions for managing tags
 */
export const TagService = {
  /**
   * Get all tags with optional filtering by name
   */
  async getTags(query?: string): Promise<Tag[]> {
    return prisma.tag.findMany({
      where: query ? {
        name: {
          contains: query,
          mode: 'insensitive',
        },
      } : undefined,
      orderBy: {
        name: 'asc',
      },
    });
  },

  /**
   * Get a single tag by ID
   */
  async getTagById(id: string): Promise<Tag | null> {
    return prisma.tag.findUnique({
      where: { id },
    });
  },

  /**
   * Create a new tag
   */
  async createTag(data: CreateTagInput, userId: string): Promise<Tag> {
    // Check if tag with this name already exists
    const existingTag = await prisma.tag.findFirst({
      where: {
        name: {
          equals: data.name,
          mode: 'insensitive',
        },
      },
    });

    if (existingTag) {
      throw new Error('A tag with this name already exists');
    }

    return prisma.tag.create({
      data: {
        name: data.name,
        description: data.description,
        color: data.color || '#3B82F6', // Default blue color
        createdById: userId,
      },
    });
  },

  /**
   * Update an existing tag
   */
  async updateTag(data: UpdateTagInput): Promise<Tag> {
    // Check if tag exists
    const existingTag = await prisma.tag.findUnique({
      where: { id: data.id },
    });

    if (!existingTag) {
      throw new Error('Tag not found');
    }

    // Check if updated name conflicts with another tag
    if (data.name && data.name !== existingTag.name) {
      const conflictingTag = await prisma.tag.findFirst({
        where: {
          name: {
            equals: data.name,
            mode: 'insensitive',
          },
          id: {
            not: data.id,
          },
        },
      });

      if (conflictingTag) {
        throw new Error('A tag with this name already exists');
      }
    }

    return prisma.tag.update({
      where: { id: data.id },
      data: {
        name: data.name,
        description: data.description,
        color: data.color,
        updatedAt: new Date(),
      },
    });
  },

  /**
   * Delete a tag by ID
   */
  async deleteTag(id: string): Promise<boolean> {
    // Check if tag exists
    const existingTag = await prisma.tag.findUnique({
      where: { id },
    });

    if (!existingTag) {
      throw new Error('Tag not found');
    }

    // Check if tag is in use
    const contentTagsCount = await prisma.contentTag.count({
      where: {
        tagId: id,
      },
    });

    if (contentTagsCount > 0) {
      throw new Error(`Cannot delete a tag that is in use (${contentTagsCount} contents)`);
    }

    await prisma.tag.delete({
      where: { id },
    });

    return true;
  },

  /**
   * Get content items by tag ID
   */
  async getContentByTagId(tagId: string, limit: number = 10) {
    return prisma.content.findMany({
      where: {
        tags: {
          some: {
            tagId,
          },
        },
        published: true,
      },
      take: limit,
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        tags: {
          include: {
            tag: true,
          },
        },
      },
    });
  },

  /**
   * Get popular tags based on usage count
   */
  async getPopularTags(limit: number = 10): Promise<Array<Tag & { count: number }>> {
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

    return tagsWithCount.map(tag => ({
      id: tag.id,
      name: tag.name,
      color: tag.color,
      description: tag.description,
      createdAt: tag.createdAt,
      updatedAt: tag.updatedAt,
      createdById: tag.createdById,
      count: tag._count.contents,
    }));
  },

  /**
   * Add a tag to content
   */
  async addTagToContent(contentId: string, tagId: string): Promise<void> {
    // Check if the relationship already exists
    const existing = await prisma.contentTag.findFirst({
      where: {
        contentId,
        tagId,
      },
    });

    if (!existing) {
      await prisma.contentTag.create({
        data: {
          contentId,
          tagId,
        },
      });
    }
  },

  /**
   * Remove a tag from content
   */
  async removeTagFromContent(contentId: string, tagId: string): Promise<void> {
    await prisma.contentTag.deleteMany({
      where: {
        contentId,
        tagId,
      },
    });
  },

  /**
   * Get tags for a specific content item
   */
  async getTagsForContent(contentId: string): Promise<Tag[]> {
    const contentTags = await prisma.contentTag.findMany({
      where: {
        contentId,
      },
      include: {
        tag: true,
      },
    });

    return contentTags.map(ct => ct.tag);
  }
}; 