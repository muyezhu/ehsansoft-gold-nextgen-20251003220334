import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';

// Content types
enum ContentType {
  PAGE = 'PAGE',
  BLOG = 'BLOG',
  HELP = 'HELP',
  ANNOUNCEMENT = 'ANNOUNCEMENT',
  FAQ = 'FAQ',
}

// Content status
enum ContentStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  ARCHIVED = 'ARCHIVED',
  SCHEDULED = 'SCHEDULED',
}

// Content item interface
interface ContentItem {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  type: ContentType;
  status: ContentStatus;
  isPublic: boolean;
  tags: string[];
  authorId: string;
  authorName: string;
  createdAt: Date;
  updatedAt: Date;
  publishedAt: Date | null;
  scheduledAt: Date | null;
  featuredImage: string | null;
}

// GET route to fetch CMS content items
export async function GET(request: Request) {
  try {
    const session = await getSession();
    
    // Check if user is authenticated and is an admin
    if (!session || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const type = searchParams.get('type') || 'all';
    const status = searchParams.get('status') || 'all';
    const page = parseInt(searchParams.get('page') || '1', 10);
    const per = parseInt(searchParams.get('per') || '10', 10);
    const sortBy = searchParams.get('sortBy') || 'updatedAt';
    const order = searchParams.get('order') || 'desc';
    
    // This would be a database query in a real implementation
    // For now, we'll use mock data
    const items = generateMockContentItems();
    
    // Apply filters
    let filteredItems = items;
    
    if (search) {
      filteredItems = filteredItems.filter(item => 
        item.title.toLowerCase().includes(search.toLowerCase()) ||
        item.content.toLowerCase().includes(search.toLowerCase()) ||
        item.tags.some(tag => tag.toLowerCase().includes(search.toLowerCase()))
      );
    }
    
    if (type !== 'all') {
      filteredItems = filteredItems.filter(item => item.type === type);
    }
    
    if (status !== 'all') {
      filteredItems = filteredItems.filter(item => item.status === status);
    }
    
    // Apply sorting
    filteredItems.sort((a, b) => {
      const aValue = a[sortBy as keyof ContentItem];
      const bValue = b[sortBy as keyof ContentItem];
      
      if (aValue === null) return order === 'asc' ? -1 : 1;
      if (bValue === null) return order === 'asc' ? 1 : -1;
      
      if (aValue instanceof Date && bValue instanceof Date) {
        return order === 'asc'
          ? aValue.getTime() - bValue.getTime()
          : bValue.getTime() - aValue.getTime();
      }
      
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return order === 'asc'
          ? aValue.localeCompare(bValue)
          : bValue.localeCompare(aValue);
      }
      
      // For other types, just use basic comparison
      return order === 'asc'
        ? (aValue > bValue ? 1 : -1)
        : (bValue > aValue ? 1 : -1);
    });
    
    // Paginate results
    const start = (page - 1) * per;
    const end = start + per;
    const paginatedItems = filteredItems.slice(start, end);
    
    return NextResponse.json({
      items: paginatedItems,
      total: filteredItems.length,
      page,
      per,
      totalPages: Math.ceil(filteredItems.length / per),
    });
  } catch (error) {
    console.error('Error fetching CMS content:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST route to create/update CMS content
export async function POST(request: Request) {
  try {
    const session = await getSession();
    
    // Check if user is authenticated and is an admin
    if (!session || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // Parse request body
    const data = await request.json();
    
    // Validate required fields
    if (!data.title || !data.slug || !data.content || !data.type || !data.status) {
      return NextResponse.json(
        { error: 'Missing required fields: title, slug, content, type, and status are required' },
        { status: 400 }
      );
    }
    
    // This would be a database operation in a real implementation
    // For now, we'll just return a success response with a mock ID
    
    return NextResponse.json({
      success: true,
      id: `content-${Date.now()}`,
      message: `Content "${data.title}" has been saved`,
    });
  } catch (error) {
    console.error('Error saving CMS content:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// Helper function to generate mock data
function generateMockContentItems(): ContentItem[] {
  const items: ContentItem[] = [];
  const contentTypes = Object.values(ContentType);
  const statuses = Object.values(ContentStatus);
  
  const titles = [
    'Getting Started with MelliGold',
    'How to Buy Gold',
    'Understanding Gold Investments',
    'Gold Market Trends',
    'Security Features of MelliGold',
    'Investing for Beginners',
    'Digital Gold vs. Physical Gold',
    'Tax Implications of Gold Investments',
    'Setting Up Two-Factor Authentication',
    'Withdrawing to Your Bank Account',
    'Our Mission and Vision',
    'Meet the Team',
    'Frequently Asked Questions',
    'Terms of Service',
    'Privacy Policy',
    'Gold Price History',
    'Investment Strategies',
    'Upcoming Platform Features',
    'User Testimonials',
    'Contact Information',
  ];
  
  for (let i = 0; i < titles.length; i++) {
    const title = titles[i];
    const randomType = contentTypes[Math.floor(Math.random() * contentTypes.length)];
    const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];
    const isPublic = Math.random() > 0.3;
    
    const createdAt = new Date(Date.now() - Math.floor(Math.random() * 365 * 24 * 60 * 60 * 1000));
    const updatedAt = new Date(createdAt.getTime() + Math.floor(Math.random() * 30 * 24 * 60 * 60 * 1000));
    
    let publishedAt = null;
    if (randomStatus === ContentStatus.PUBLISHED) {
      publishedAt = new Date(updatedAt.getTime() + Math.floor(Math.random() * 7 * 24 * 60 * 60 * 1000));
    }
    
    let scheduledAt = null;
    if (randomStatus === ContentStatus.SCHEDULED) {
      scheduledAt = new Date(Date.now() + Math.floor(Math.random() * 30 * 24 * 60 * 60 * 1000));
    }
    
    const randomTags = [];
    const possibleTags = ['gold', 'investment', 'tutorial', 'beginner', 'advanced', 'security', 'finance', 'market', 'trends', 'news'];
    const tagCount = Math.floor(Math.random() * 4) + 1;
    
    for (let j = 0; j < tagCount; j++) {
      const randomTag = possibleTags[Math.floor(Math.random() * possibleTags.length)];
      if (!randomTags.includes(randomTag)) {
        randomTags.push(randomTag);
      }
    }
    
    items.push({
      id: `content-${i + 1}`,
      title,
      slug: title.toLowerCase().replace(/[^\w\s]/gi, '').replace(/\s+/g, '-'),
      excerpt: `This is a brief excerpt for "${title}" that would appear in search results or content listings.`,
      content: `<h1>${title}</h1><p>This is the main content for "${title}". In a real application, this would be much longer and formatted with HTML.</p>`,
      type: randomType,
      status: randomStatus,
      isPublic,
      tags: randomTags,
      authorId: `user-${Math.floor(Math.random() * 10) + 1}`,
      authorName: `Admin User ${Math.floor(Math.random() * 5) + 1}`,
      createdAt,
      updatedAt,
      publishedAt,
      scheduledAt,
      featuredImage: Math.random() > 0.5 ? `/images/content-${i + 1}.jpg` : null,
    });
  }
  
  return items;
} 