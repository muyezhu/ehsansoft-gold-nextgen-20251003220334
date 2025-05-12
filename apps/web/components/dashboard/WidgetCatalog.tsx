'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  LineChart, 
  BarChart, 
  PieChart,
  Wallet, 
  Clock, 
  ShoppingCart, 
  CreditCard, 
  DollarSign, 
  Activity,
  Package, 
  Gift,
  Bell,
  User,
  Settings,
  Search
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface WidgetCatalogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAddWidget: (widgetType: string) => void;
}

interface WidgetOption {
  id: string;
  name: string;
  description: string;
  icon: React.ElementType;
  category: 'finance' | 'analytics' | 'user' | 'system';
  isPopular?: boolean;
  isNew?: boolean;
}

export function WidgetCatalog({ open, onOpenChange, onAddWidget }: WidgetCatalogProps) {
  const [searchQuery, setSearchQuery] = useState('');
  
  const widgetOptions: WidgetOption[] = [
    // Finance Widgets
    { 
      id: 'irtWallet', 
      name: 'موجودی ریالی', 
      description: 'نمایش موجودی حساب ریالی شما', 
      icon: Wallet, 
      category: 'finance',
      isPopular: true
    },
    { 
      id: 'goldWallet', 
      name: 'موجودی طلا', 
      description: 'نمایش موجودی طلای شما', 
      icon: DollarSign, 
      category: 'finance',
      isPopular: true
    },
    { 
      id: 'goldPrice', 
      name: 'قیمت طلا', 
      description: 'نمایش قیمت لحظه‌ای طلا', 
      icon: LineChart, 
      category: 'finance'
    },
    { 
      id: 'goldChart', 
      name: 'نمودار قیمت', 
      description: 'نمایش نمودار قیمت طلا', 
      icon: LineChart, 
      category: 'finance'
    },
    { 
      id: 'creditCards', 
      name: 'کارت های بانکی', 
      description: 'مدیریت کارت های بانکی شما', 
      icon: CreditCard, 
      category: 'finance'
    },
    
    // Analytics Widgets
    { 
      id: 'recentTransactions', 
      name: 'تراکنش‌های اخیر', 
      description: 'نمایش آخرین تراکنش‌های انجام شده', 
      icon: Clock, 
      category: 'analytics',
      isPopular: true
    },
    { 
      id: 'investmentSummary', 
      name: 'خلاصه سرمایه گذاری', 
      description: 'نمایش خلاصه سرمایه گذاری شما', 
      icon: PieChart, 
      category: 'analytics'
    },
    { 
      id: 'profitLoss', 
      name: 'سود و زیان', 
      description: 'نمایش سود و زیان معاملات شما', 
      icon: BarChart, 
      category: 'analytics'
    },
    { 
      id: 'marketTrends', 
      name: 'روند بازار', 
      description: 'نمایش روند بازار در بازه های زمانی مختلف', 
      icon: LineChart, 
      category: 'analytics',
      isNew: true
    },
    
    // User Widgets
    { 
      id: 'quickActions', 
      name: 'دسترسی سریع', 
      description: 'دکمه‌های میانبر برای عملیات پرکاربرد', 
      icon: Activity, 
      category: 'user',
      isPopular: true
    },
    { 
      id: 'activeOrders', 
      name: 'سفارشات فعال', 
      description: 'نمایش تعداد سفارشات در حال انجام', 
      icon: Package, 
      category: 'user'
    },
    { 
      id: 'rewards', 
      name: 'امتیازات', 
      description: 'نمایش امتیازات و پاداش‌های شما', 
      icon: Gift, 
      category: 'user'
    },
    { 
      id: 'userProfile', 
      name: 'پروفایل کاربری', 
      description: 'نمایش و دسترسی سریع به تنظیمات حساب کاربری', 
      icon: User, 
      category: 'user'
    },
    
    // System Widgets
    { 
      id: 'notifications', 
      name: 'اعلان‌ها', 
      description: 'نمایش اعلان‌های سیستم', 
      icon: Bell, 
      category: 'system',
      isNew: true
    },
    { 
      id: 'systemStatus', 
      name: 'وضعیت سیستم', 
      description: 'نمایش وضعیت کلی سیستم و سرویس ها', 
      icon: Activity, 
      category: 'system'
    },
    { 
      id: 'settings', 
      name: 'تنظیمات', 
      description: 'دسترسی سریع به تنظیمات', 
      icon: Settings, 
      category: 'system'
    }
  ];

  // Filter widgets based on search query
  const filteredWidgets = searchQuery.trim() === '' 
    ? widgetOptions 
    : widgetOptions.filter(widget => 
        widget.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        widget.description.toLowerCase().includes(searchQuery.toLowerCase())
      );

  const renderWidgetList = (category?: string) => {
    const widgets = category 
      ? filteredWidgets.filter(w => w.category === category)
      : filteredWidgets;

    if (widgets.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center p-8 text-center text-muted-foreground">
          <Search className="h-10 w-10 mb-4 opacity-20" />
          <p>هیچ ابزارکی یافت نشد.</p>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-1">
        {widgets.map((widget) => (
          <div
            key={widget.id}
            className="relative group flex flex-col border rounded-lg p-4 hover:border-primary transition-colors cursor-pointer"
            onClick={() => {
              onAddWidget(widget.id);
              onOpenChange(false);
            }}
          >
            <div className="flex items-start justify-between mb-2">
              <div className="flex items-center">
                <div className="h-9 w-9 rounded-md bg-primary/10 flex items-center justify-center text-primary mr-3">
                  <widget.icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-medium text-sm">{widget.name}</h3>
                  <p className="text-xs text-muted-foreground mt-1">{widget.description}</p>
                </div>
              </div>
            </div>
            
            <div className="flex mt-auto pt-2">
              {widget.isPopular && (
                <Badge variant="secondary" className="mr-2">محبوب</Badge>
              )}
              {widget.isNew && (
                <Badge variant="outline" className="border-green-500 text-green-500">جدید</Badge>
              )}
            </div>
            
            <div className="absolute inset-0 rounded-lg bg-primary/5 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity duration-200">
              <Button variant="secondary" size="sm" className="translate-y-1 group-hover:translate-y-0 transition-transform">
                افزودن ابزارک
              </Button>
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[950px] max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-xl text-center mb-1">افزودن ابزارک به داشبورد</DialogTitle>
          <div className="py-3 border-b">
            <Input
              placeholder="جستجوی ابزارک..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="max-w-md mx-auto"
            />
          </div>
        </DialogHeader>
        
        <Tabs defaultValue="all" className="flex-1 overflow-hidden flex flex-col">
          <TabsList className="w-full justify-start border-b rounded-none px-4">
            <TabsTrigger value="all">همه</TabsTrigger>
            <TabsTrigger value="finance">مالی</TabsTrigger>
            <TabsTrigger value="analytics">تحلیلی</TabsTrigger>
            <TabsTrigger value="user">کاربری</TabsTrigger>
            <TabsTrigger value="system">سیستم</TabsTrigger>
          </TabsList>
          
          <div className="flex-1 overflow-y-auto pt-4 pb-2">
            <TabsContent value="all" className="m-0">
              {renderWidgetList()}
            </TabsContent>
            
            <TabsContent value="finance" className="m-0">
              {renderWidgetList('finance')}
            </TabsContent>
            
            <TabsContent value="analytics" className="m-0">
              {renderWidgetList('analytics')}  
            </TabsContent>
            
            <TabsContent value="user" className="m-0">
              {renderWidgetList('user')}
            </TabsContent>
            
            <TabsContent value="system" className="m-0">
              {renderWidgetList('system')}
            </TabsContent>
          </div>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
} 