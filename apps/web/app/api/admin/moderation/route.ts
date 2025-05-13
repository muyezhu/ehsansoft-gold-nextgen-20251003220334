import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';

// Enums for moderation
enum ContentType {
  COMMENT = 'comment',
  POST = 'post',
  PROFILE = 'profile',
  MESSAGE = 'message',
  REVIEW = 'review',
}

enum PriorityLevel {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

enum ModerationStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  FLAGGED = 'flagged',
  UNDER_REVIEW = 'under_review',
}

enum ModerationReason {
  SPAM = 'spam',
  HARASSMENT = 'harassment',
  HATE_SPEECH = 'hate_speech',
  VIOLENCE = 'violence',
  ADULT_CONTENT = 'adult_content',
  SCAM = 'scam',
  MISINFORMATION = 'misinformation',
  OTHER = 'other',
}

// Type definitions
interface ContentItem {
  id: string;
  userId: string;
  userName: string;
  userReputation: number;
  type: ContentType;
  content: string;
  createdAt: Date;
  priority: PriorityLevel;
  status: ModerationStatus;
  flaggedReasons: ModerationReason[];
  aiConfidence: number;
  aiSuggestion?: string;
}

// GET route to fetch moderation items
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
    const status = searchParams.get('status') || 'all';
    const priority = searchParams.get('priority') || 'all';
    const type = searchParams.get('type') || 'all';
    const page = parseInt(searchParams.get('page') || '1', 10);
    const per = parseInt(searchParams.get('per') || '10', 10);
    
    // This would be a database query in a real implementation
    // For now, we'll use mock data
    const items = generateMockContentItems();
    
    // Apply filters
    let filteredItems = items;
    
    if (search) {
      filteredItems = filteredItems.filter(item => 
        item.content.toLowerCase().includes(search.toLowerCase()) ||
        item.userName.toLowerCase().includes(search.toLowerCase()) ||
        item.id.toLowerCase().includes(search.toLowerCase())
      );
    }
    
    if (status !== 'all') {
      filteredItems = filteredItems.filter(item => item.status === status);
    }
    
    if (priority !== 'all') {
      filteredItems = filteredItems.filter(item => item.priority === priority);
    }
    
    if (type !== 'all') {
      filteredItems = filteredItems.filter(item => item.type === type);
    }
    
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
    console.error('Error fetching moderation items:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST route to update moderation status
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
    if (!data.itemId || !data.action) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }
    
    // This would update the database in a real implementation
    // For now, we'll just return a success response
    
    return NextResponse.json({
      success: true,
      message: `Content ${data.itemId} has been ${data.action}`,
    });
  } catch (error) {
    console.error('Error updating moderation status:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// Helper function to generate mock data
function generateMockContentItems(): ContentItem[] {
  const items: ContentItem[] = [];
  const contentTypes = Object.values(ContentType);
  const priorityLevels = Object.values(PriorityLevel);
  const statuses = Object.values(ModerationStatus);
  const reasons = Object.values(ModerationReason);
  
  for (let i = 1; i <= 50; i++) {
    const randomType = contentTypes[Math.floor(Math.random() * contentTypes.length)];
    const randomPriority = priorityLevels[Math.floor(Math.random() * priorityLevels.length)];
    
    // Make most items pending to simulate a real moderation queue
    const randomStatus = i <= 40 
      ? ModerationStatus.PENDING 
      : statuses[Math.floor(Math.random() * statuses.length)];
    
    const randomReasonCount = Math.floor(Math.random() * 3) + 1;
    const randomReasons: ModerationReason[] = [];
    
    for (let j = 0; j < randomReasonCount; j++) {
      const randomReason = reasons[Math.floor(Math.random() * reasons.length)];
      if (!randomReasons.includes(randomReason)) {
        randomReasons.push(randomReason);
      }
    }
    
    items.push({
      id: `content-${i}`,
      userId: `user-${Math.floor(Math.random() * 100) + 1}`,
      userName: `User ${Math.floor(Math.random() * 100) + 1}`,
      userReputation: Math.floor(Math.random() * 100),
      type: randomType,
      content: `Sample ${randomType} content that needs moderation. This is item #${i}.`,
      createdAt: new Date(Date.now() - Math.floor(Math.random() * 7 * 24 * 60 * 60 * 1000)),
      priority: randomPriority,
      status: randomStatus,
      flaggedReasons: randomReasons,
      aiConfidence: Math.random() * 100,
      aiSuggestion: Math.random() > 0.5 ? (Math.random() > 0.5 ? 'approve' : 'reject') : undefined,
    });
  }
  
  // Sort by priority (highest first) and then date (newest first)
  return items.sort((a, b) => {
    const priorityOrder = { critical: 3, high: 2, medium: 1, low: 0 };
    const aPriority = priorityOrder[a.priority] || 0;
    const bPriority = priorityOrder[b.priority] || 0;
    
    if (aPriority !== bPriority) {
      return bPriority - aPriority;
    }
    
    return b.createdAt.getTime() - a.createdAt.getTime();
  });
} 