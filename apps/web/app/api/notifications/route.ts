import { NextResponse } from 'next/server';

// GET /api/notifications - Fetch user notifications for dashboard
export async function GET(request: Request) {
  try {    
    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const filter = searchParams.get('filter') || 'all'; // 'all', 'unread'
    const limit = parseInt(searchParams.get('limit') || '10', 10);
    
    // In a real application, this would fetch from a database
    // For now, generate mock notifications
    const mockNotifications = getMockNotifications();
    
    // Apply filters
    let filteredNotifications = [...mockNotifications];
    if (filter === 'unread') {
      filteredNotifications = filteredNotifications.filter(n => !n.isRead);
    }
    
    // Apply limit
    filteredNotifications = filteredNotifications.slice(0, limit);
    
    return NextResponse.json({
      success: true,
      data: filteredNotifications,
      total: mockNotifications.length,
      unreadCount: mockNotifications.filter(n => !n.isRead).length
    });
    
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return NextResponse.json({ error: 'Failed to fetch notifications' }, { status: 500 });
  }
}

// POST /api/notifications/read - Mark notification(s) as read
export async function POST(request: Request) {
  try {
    const data = await request.json();
    const { id, all = false } = data;
    
    // In a real application, this would update the database
    // For demo purposes, we'll just return a success response
    
    return NextResponse.json({
      success: true,
      message: all 
        ? 'All notifications marked as read' 
        : `Notification ${id} marked as read`
    });
    
  } catch (error) {
    console.error('Error updating notifications:', error);
    return NextResponse.json({ error: 'Failed to update notifications' }, { status: 500 });
  }
}

// Helper function to generate mock notifications
function getMockNotifications() {
  return [
    {
      id: '1',
      title: 'سپرده ریالی شما واریز شد',
      message: 'مبلغ ۱۰,۰۰۰,۰۰۰ ریال به کیف پول شما واریز شد',
      type: 'success',
      date: '۵ دقیقه پیش',
      timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
      isRead: false
    },
    {
      id: '2',
      title: 'قیمت طلا افزایش یافت',
      message: 'قیمت طلا در ۲۴ ساعت گذشته ۳.۸٪ افزایش یافته است',
      type: 'info',
      date: '۲ ساعت پیش',
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      isRead: false
    },
    {
      id: '3',
      title: 'سفارش شما در حال پردازش است',
      message: 'سفارش خرید شما با کد TGP-12345 در حال پردازش است',
      type: 'info',
      date: '۵ ساعت پیش',
      timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
      isRead: true
    },
    {
      id: '4',
      title: 'کارمزد تراکنش',
      message: 'کارمزد تراکنش اخیر شما محاسبه و کسر گردید',
      type: 'info',
      date: 'دیروز',
      timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      isRead: true
    },
    {
      id: '5',
      title: 'هشدار امنیتی',
      message: 'ورود به حساب کاربری شما از یک دستگاه جدید انجام شد',
      type: 'warning',
      date: '۲ روز پیش',
      timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      isRead: true
    }
  ];
} 