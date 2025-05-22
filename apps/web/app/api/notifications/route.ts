import { NextResponse } from 'next/server';

// Sample notification data for demo purposes
const mockNotifications = [
  {
    id: 'notif-1',
    title: 'تغییر قیمت طلا',
    message: 'قیمت طلا به بالاترین حد در هفته اخیر رسید',
    isRead: false,
    date: '۱۴۰۳/۰۲/۱۵'
  },
  {
    id: 'notif-2',
    title: 'سفارش شما انجام شد',
    message: 'خرید ۰.۵ گرم طلا با موفقیت انجام شد',
    isRead: true,
    date: '۱۴۰۳/۰۲/۱۴'
  },
  {
    id: 'notif-3',
    title: 'افزایش موجودی',
    message: 'مبلغ ۱,۰۰۰,۰۰۰ تومان به کیف پول شما واریز شد',
    isRead: false,
    date: '۱۴۰۳/۰۲/۱۲'
  },
  {
    id: 'notif-4',
    title: 'تغییر رمز عبور',
    message: 'رمز عبور شما با موفقیت تغییر کرد',
    isRead: true,
    date: '۱۴۰۳/۰۲/۰۸'
  },
  {
    id: 'notif-5',
    title: 'ورود به حساب کاربری',
    message: 'ورود جدید به حساب کاربری شما از دستگاه جدید',
    isRead: false,
    date: '۱۴۰۳/۰۲/۰۷'
  },
  {
    id: 'notif-6',
    title: 'به روزرسانی سیستم',
    message: 'سیستم برای به روزرسانی به مدت ۳۰ دقیقه در دسترس نخواهد بود',
    isRead: true,
    date: '۱۴۰۳/۰۲/۰۵'
  },
  {
    id: 'notif-7',
    title: 'تأیید احراز هویت',
    message: 'احراز هویت شما با موفقیت تأیید شد',
    isRead: true,
    date: '۱۴۰۳/۰۲/۰۲'
  }
];

// GET method to fetch notifications
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const filter = searchParams.get('filter') || 'all';
    const limit = parseInt(searchParams.get('limit') || '10', 10);
    
    // Filter notifications based on the filter parameter
    let filteredNotifications = [...mockNotifications];
    if (filter === 'unread') {
      filteredNotifications = filteredNotifications.filter(notification => !notification.isRead);
    }
    
    // Apply pagination
    const paginatedNotifications = filteredNotifications.slice(0, limit);
    
    return NextResponse.json({
      success: true,
      data: paginatedNotifications,
      total: filteredNotifications.length
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch notifications' },
      { status: 500 }
    );
  }
}

// POST method to mark a notification as read
export async function POST(request: Request) {
  try {
    const { id } = await request.json();
    
    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Notification ID is required' },
        { status: 400 }
      );
    }
    
    // In a real application, this would update the database
    // For demo purposes, we'll just return success
    
    return NextResponse.json({
      success: true,
      message: 'Notification marked as read'
    });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to mark notification as read' },
      { status: 500 }
    );
  }
} 