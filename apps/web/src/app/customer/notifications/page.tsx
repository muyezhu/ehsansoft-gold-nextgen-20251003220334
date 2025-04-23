"use client";

import { useState, useEffect } from "react";
import Navbar from "../../../components/Navbar";
import Sidebar from "../../../components/Sidebar";
import { useSupabase } from "../../../hooks/useSupabase";
import { useRouter } from "next/navigation";
import { 
  Bell, 
  ArrowLeft, 
  Loader2, 
  CheckCircle2, 
  AlertTriangle, 
  Info, 
  DollarSign, 
  Package,
  Trash2,
  Check,
  History,
  ToggleLeft,
  ToggleRight,
  Filter
} from "lucide-react";
import Link from "next/link";

// Notification type
type Notification = {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'price' | 'order';
  read: boolean;
  created_at: string;
  action_url?: string;
};

export default function NotificationsPage() {
  const { supabase } = useSupabase();
  const router = useRouter();
  
  // State
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [activeFilter, setActiveFilter] = useState<'all' | 'unread'>('all');
  const [activeTab, setActiveTab] = useState<'all' | 'info' | 'order' | 'price'>('all');
  const [selectMode, setSelectMode] = useState<boolean>(false);
  const [selectedNotifications, setSelectedNotifications] = useState<string[]>([]);
  
  // Fetch notifications
  useEffect(() => {
    async function fetchNotifications() {
      setIsLoading(true);
      
      try {
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session) {
          router.push('/account/login');
          return;
        }
        
        // In a real implementation, fetch from Supabase
        // const { data, error } = await supabase
        //   .from('notifications')
        //   .select('*')
        //   .eq('user_id', session.user.id)
        //   .order('created_at', { ascending: false });
        
        // For now, let's use mock data
        const mockNotifications: Notification[] = [
          {
            id: '1',
            title: 'خوش آمدید',
            message: 'به ملی گلد خوش آمدید. حساب کاربری شما با موفقیت ایجاد شد.',
            type: 'info',
            read: true,
            created_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString() // 30 days ago
          },
          {
            id: '2',
            title: 'تغییرات قیمت طلا',
            message: 'قیمت طلا با ۲ درصد افزایش به هر گرم ۲۷,۵۲۰,۰۰۰ تومان رسید.',
            type: 'price',
            read: true,
            created_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days ago
            action_url: '/trading'
          },
          {
            id: '3',
            title: 'پرداخت موفق',
            message: 'پرداخت شما به مبلغ ۵,۰۰۰,۰۰۰ تومان با موفقیت انجام شد و به کیف پول شما افزوده شد.',
            type: 'success',
            read: true,
            created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), // 5 days ago
            action_url: '/wallet/irt'
          },
          {
            id: '4',
            title: 'خرید خودکار انجام شد',
            message: 'سفارش خرید خودکار طلا به مقدار ۱.۵ گرم با موفقیت انجام شد.',
            type: 'order',
            read: false,
            created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(), // 3 days ago
            action_url: '/automatic-buysell'
          },
          {
            id: '5',
            title: 'هشدار امنیتی',
            message: 'یک ورود جدید به حساب کاربری شما از مرورگر Chrome در دستگاه Windows شناسایی شد.',
            type: 'warning',
            read: false,
            created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days ago
            action_url: '/security'
          },
          {
            id: '6',
            title: 'تغییرات قیمت طلا',
            message: 'قیمت طلا با ۱.۵ درصد کاهش به هر گرم ۲۷,۱۲۰,۰۰۰ تومان رسید.',
            type: 'price',
            read: false,
            created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
            action_url: '/trading'
          },
          {
            id: '7',
            title: 'بروزرسانی سیستم',
            message: 'سیستم ملی گلد بروزرسانی شد. ویژگی‌های جدید مشاهده تاریخچه قیمت و هشدار قیمت اضافه شده است.',
            type: 'info',
            read: false,
            created_at: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(), // 12 hours ago
          }
        ];
        
        setNotifications(mockNotifications);
      } catch (err) {
        console.error('Error fetching notifications:', err);
      } finally {
        setIsLoading(false);
      }
    }
    
    fetchNotifications();
  }, [router, supabase]);
  
  // Filter notifications based on active tab and filter
  const filteredNotifications = notifications.filter(notification => {
    // Filter by read status
    if (activeFilter === 'unread' && notification.read) {
      return false;
    }
    
    // Filter by type
    if (activeTab !== 'all' && notification.type !== activeTab) {
      return false;
    }
    
    return true;
  });
  
  // Handle mark as read
  const markAsRead = async (id: string) => {
    try {
      // In a real implementation, update in Supabase
      // await supabase
      //   .from('notifications')
      //   .update({ read: true })
      //   .eq('id', id);
      
      // For now, update local state
      setNotifications(notifications.map(notification => 
        notification.id === id ? { ...notification, read: true } : notification
      ));
    } catch (err) {
      console.error('Error marking notification as read:', err);
    }
  };
  
  // Handle mark all as read
  const markAllAsRead = async () => {
    try {
      // In a real implementation, update in Supabase
      // const notificationIds = filteredNotifications.filter(n => !n.read).map(n => n.id);
      // if (notificationIds.length > 0) {
      //   await supabase
      //     .from('notifications')
      //     .update({ read: true })
      //     .in('id', notificationIds);
      // }
      
      // For now, update local state
      setNotifications(notifications.map(notification => {
        if (filteredNotifications.some(n => n.id === notification.id && !n.read)) {
          return { ...notification, read: true };
        }
        return notification;
      }));
      
      setSelectedNotifications([]);
    } catch (err) {
      console.error('Error marking all notifications as read:', err);
    }
  };
  
  // Handle delete notification
  const deleteNotification = async (id: string) => {
    try {
      // In a real implementation, delete from Supabase
      // await supabase
      //   .from('notifications')
      //   .delete()
      //   .eq('id', id);
      
      // For now, update local state
      setNotifications(notifications.filter(notification => notification.id !== id));
      setSelectedNotifications(selectedNotifications.filter(notificationId => notificationId !== id));
    } catch (err) {
      console.error('Error deleting notification:', err);
    }
  };
  
  // Handle delete selected notifications
  const deleteSelectedNotifications = async () => {
    try {
      // In a real implementation, delete from Supabase
      // if (selectedNotifications.length > 0) {
      //   await supabase
      //     .from('notifications')
      //     .delete()
      //     .in('id', selectedNotifications);
      // }
      
      // For now, update local state
      setNotifications(notifications.filter(notification => !selectedNotifications.includes(notification.id)));
      setSelectedNotifications([]);
    } catch (err) {
      console.error('Error deleting selected notifications:', err);
    }
  };
  
  // Toggle notification selection
  const toggleSelection = (id: string) => {
    if (selectedNotifications.includes(id)) {
      setSelectedNotifications(selectedNotifications.filter(notificationId => notificationId !== id));
    } else {
      setSelectedNotifications([...selectedNotifications, id]);
    }
  };
  
  // Format date to Persian format
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffSeconds < 60) {
      return 'چند لحظه پیش';
    } else if (diffSeconds < 3600) {
      return `${Math.floor(diffSeconds / 60)} دقیقه پیش`;
    } else if (diffSeconds < 86400) {
      return `${Math.floor(diffSeconds / 3600)} ساعت پیش`;
    } else if (diffSeconds < 604800) {
      return `${Math.floor(diffSeconds / 86400)} روز پیش`;
    } else {
      const options: Intl.DateTimeFormatOptions = { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
      };
      return new Intl.DateTimeFormat('fa-IR', options).format(date);
    }
  };
  
  // Get notification icon based on type
  const getNotificationIcon = (type: string) => {
    switch(type) {
      case 'info':
        return <Info className="w-5 h-5 text-blue-500" />;
      case 'success':
        return <CheckCircle2 className="w-5 h-5 text-green-500" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-amber-500" />;
      case 'price':
        return <DollarSign className="w-5 h-5 text-purple-500" />;
      case 'order':
        return <Package className="w-5 h-5 text-primary" />;
      default:
        return <Bell className="w-5 h-5 text-gray-500" />;
    }
  };
  
  // Get notification type label
  const getNotificationTypeLabel = (type: string) => {
    switch(type) {
      case 'info':
        return 'اطلاعیه';
      case 'success':
        return 'موفقیت';
      case 'warning':
        return 'هشدار';
      case 'price':
        return 'قیمت';
      case 'order':
        return 'سفارش';
      default:
        return 'اعلان';
    }
  };
  
  // Get background color based on type
  const getNotificationBgColor = (type: string) => {
    switch(type) {
      case 'info':
        return 'bg-blue-50';
      case 'success':
        return 'bg-green-50';
      case 'warning':
        return 'bg-amber-50';
      case 'price':
        return 'bg-purple-50';
      case 'order':
        return 'bg-primary/5';
      default:
        return 'bg-gray-50';
    }
  };
  
  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-5xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center">
                <Bell className="h-6 w-6 text-primary ml-2" />
                <h1 className="text-2xl font-bold text-dark-500">اعلان‌های من</h1>
              </div>
              <Link href="/dashboard" className="text-primary flex items-center hover:underline">
                <ArrowLeft className="h-4 w-4 ml-1" />
                بازگشت به داشبورد
              </Link>
            </div>
            
            {/* Control Panel */}
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 mb-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                {/* Tabs */}
                <div className="flex space-x-reverse space-x-2 overflow-x-auto">
                  <button
                    onClick={() => setActiveTab('all')}
                    className={`px-4 py-2 rounded-lg text-sm whitespace-nowrap ${
                      activeTab === 'all' 
                        ? 'bg-primary text-white' 
                        : 'bg-gray-100 text-dark-400 hover:bg-gray-200'
                    }`}
                  >
                    همه
                  </button>
                  <button
                    onClick={() => setActiveTab('info')}
                    className={`px-4 py-2 rounded-lg text-sm flex items-center whitespace-nowrap ${
                      activeTab === 'info' 
                        ? 'bg-blue-500 text-white' 
                        : 'bg-gray-100 text-dark-400 hover:bg-gray-200'
                    }`}
                  >
                    <Info className="w-4 h-4 ml-1 inline" />
                    اطلاعیه‌ها
                  </button>
                  <button
                    onClick={() => setActiveTab('price')}
                    className={`px-4 py-2 rounded-lg text-sm flex items-center whitespace-nowrap ${
                      activeTab === 'price' 
                        ? 'bg-purple-500 text-white' 
                        : 'bg-gray-100 text-dark-400 hover:bg-gray-200'
                    }`}
                  >
                    <DollarSign className="w-4 h-4 ml-1 inline" />
                    قیمت‌ها
                  </button>
                  <button
                    onClick={() => setActiveTab('order')}
                    className={`px-4 py-2 rounded-lg text-sm flex items-center whitespace-nowrap ${
                      activeTab === 'order' 
                        ? 'bg-primary text-white' 
                        : 'bg-gray-100 text-dark-400 hover:bg-gray-200'
                    }`}
                  >
                    <Package className="w-4 h-4 ml-1 inline" />
                    سفارش‌ها
                  </button>
                </div>
                
                {/* Controls */}
                <div className="flex items-center space-x-reverse space-x-3">
                  <button
                    onClick={() => setActiveFilter(activeFilter === 'all' ? 'unread' : 'all')}
                    className="flex items-center text-dark-400 text-sm hover:text-primary"
                  >
                    {activeFilter === 'all' ? (
                      <ToggleLeft className="w-5 h-5 ml-1" />
                    ) : (
                      <ToggleRight className="w-5 h-5 ml-1 text-primary" />
                    )}
                    {activeFilter === 'all' ? 'همه' : 'خوانده نشده'}
                  </button>
                  
                  <div className="border-r border-gray-300 h-6 mx-1"></div>
                  
                  <button
                    onClick={() => setSelectMode(!selectMode)}
                    className={`text-sm ${selectMode ? 'text-primary' : 'text-dark-400 hover:text-primary'}`}
                  >
                    <Filter className="w-4 h-4 ml-1 inline" />
                    انتخاب
                  </button>
                  
                  {selectedNotifications.length > 0 && (
                    <>
                      <div className="border-r border-gray-300 h-6 mx-1"></div>
                      
                      <button
                        onClick={markAllAsRead}
                        className="text-green-600 text-sm hover:underline flex items-center"
                      >
                        <Check className="w-4 h-4 ml-1" />
                        خوانده شده ({selectedNotifications.length})
                      </button>
                      
                      <button
                        onClick={deleteSelectedNotifications}
                        className="text-red-600 text-sm hover:underline flex items-center"
                      >
                        <Trash2 className="w-4 h-4 ml-1" />
                        حذف ({selectedNotifications.length})
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
            
            {/* Notifications */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              {isLoading ? (
                <div className="flex justify-center items-center h-64">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
              ) : filteredNotifications.length === 0 ? (
                <div className="p-8 text-center">
                  <Bell className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <h3 className="text-lg font-medium text-dark-500 mb-1">اعلانی وجود ندارد</h3>
                  <p className="text-dark-300">
                    {activeFilter === 'unread' 
                      ? 'همه اعلان‌ها خوانده شده‌اند' 
                      : 'در حال حاضر هیچ اعلانی برای نمایش وجود ندارد'}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {filteredNotifications.map((notification) => (
                    <div 
                      key={notification.id} 
                      className={`p-4 transition-colors ${notification.read ? '' : 'bg-gray-50'} ${
                        selectedNotifications.includes(notification.id) ? 'bg-primary/5' : ''
                      }`}
                    >
                      <div className="flex items-start">
                        {/* Selection Checkbox (when in select mode) */}
                        {selectMode && (
                          <div className="pt-1 ml-3">
                            <input
                              type="checkbox"
                              checked={selectedNotifications.includes(notification.id)}
                              onChange={() => toggleSelection(notification.id)}
                              className="w-5 h-5 rounded border-gray-300 text-primary focus:ring-primary"
                            />
                          </div>
                        )}
                        
                        {/* Icon */}
                        <div className={`w-10 h-10 rounded-full ${getNotificationBgColor(notification.type)} flex items-center justify-center ml-3 flex-shrink-0`}>
                          {getNotificationIcon(notification.type)}
                        </div>
                        
                        {/* Content */}
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center">
                              <h3 className={`font-bold text-dark-500 ${!notification.read ? 'font-extrabold' : ''}`}>
                                {notification.title}
                              </h3>
                              {!notification.read && (
                                <span className="mr-2 bg-primary w-2 h-2 rounded-full inline-block"></span>
                              )}
                            </div>
                            <div className="flex items-center text-dark-300 text-xs">
                              <span className="border border-gray-200 rounded-full px-2 py-0.5 mr-1">
                                {getNotificationTypeLabel(notification.type)}
                              </span>
                              <span>{formatDate(notification.created_at)}</span>
                            </div>
                          </div>
                          
                          <p className="text-dark-400 text-sm mb-2">
                            {notification.message}
                          </p>
                          
                          <div className="flex items-center justify-between mt-2">
                            <div className="space-x-reverse space-x-3 flex items-center">
                              {notification.action_url && (
                                <Link 
                                  href={notification.action_url} 
                                  className="text-primary text-sm hover:underline"
                                >
                                  مشاهده جزئیات
                                </Link>
                              )}
                              
                              {!notification.read && (
                                <button
                                  onClick={() => markAsRead(notification.id)}
                                  className="text-green-600 text-sm hover:underline flex items-center"
                                >
                                  <Check className="w-4 h-4 ml-1" />
                                  خوانده شده
                                </button>
                              )}
                            </div>
                            
                            <button
                              onClick={() => deleteNotification(notification.id)}
                              className="text-gray-400 hover:text-red-500"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              
              {/* Load More / Summary */}
              <div className="p-4 bg-gray-50 border-t border-gray-100 flex justify-between items-center">
                <button className="text-primary text-sm hover:underline flex items-center">
                  <History className="w-4 h-4 ml-1" />
                  بارگذاری بیشتر
                </button>
                
                <div className="text-dark-300 text-sm">
                  نمایش {filteredNotifications.length} از {notifications.length} اعلان
                </div>
              </div>
            </div>
            
            {/* Settings Panel */}
            <div className="mt-8">
              <h2 className="text-lg font-bold text-dark-500 mb-4">تنظیمات اعلان‌ها</h2>
              
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <div className="space-y-6">
                  <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                    <div>
                      <p className="font-medium text-dark-500">اعلان‌های قیمت</p>
                      <p className="text-dark-300 text-sm">دریافت اعلان‌های تغییرات قیمت طلا</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" value="" className="sr-only peer" defaultChecked />
                      <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:translate-x-[-100%] peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                    </label>
                  </div>
                  
                  <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                    <div>
                      <p className="font-medium text-dark-500">اعلان‌های سفارش</p>
                      <p className="text-dark-300 text-sm">دریافت اعلان‌های مربوط به سفارش‌ها و معاملات</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" value="" className="sr-only peer" defaultChecked />
                      <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:translate-x-[-100%] peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                    </label>
                  </div>
                  
                  <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                    <div>
                      <p className="font-medium text-dark-500">اعلان‌های امنیتی</p>
                      <p className="text-dark-300 text-sm">دریافت اعلان‌های مربوط به امنیت حساب کاربری</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" value="" className="sr-only peer" defaultChecked />
                      <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:translate-x-[-100%] peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                    </label>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-dark-500">اعلان‌های تبلیغاتی</p>
                      <p className="text-dark-300 text-sm">دریافت اعلان‌های مربوط به اخبار و پیشنهادات</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" value="" className="sr-only peer" />
                      <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:translate-x-[-100%] peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
