"use client";

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { WidgetCatalog } from './WidgetCatalog';
import { Widget } from './Widget';

interface UserDashboardProps {
  className?: string;
}

// Widget interface used in this component
interface WidgetItem {
  id: string;
  type: string;
  settings?: Record<string, any>;
}

// Default widgets for new users
const DEFAULT_WIDGETS: WidgetItem[] = [
  {
    id: "widget-1",
    type: "goldChart", 
    settings: { title: "روند قیمت طلا" }
  },
  {
    id: "widget-2",
    type: "notifications",
    settings: { title: "اعلان‌ها" }
  },
  {
    id: "widget-3",
    type: "irtWallet",
    settings: { title: "موجودی ریالی" }
  },
  {
    id: "widget-4",
    type: "goldWallet",
    settings: { title: "موجودی طلا" }
  },
  {
    id: "widget-5",
    type: "portfolioChart",
    settings: { title: "ارزش سبد دارایی", period: "1m" }
  },
  {
    id: "widget-6",
    type: "recentTransactions",
    settings: { title: "تراکنش‌های اخیر", pageSize: 5, showStatus: true, showRefresh: true }
  }
];

// Component to manage the dashboard UI
export function UserDashboard({ className = '' }: UserDashboardProps) {
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [widgets, setWidgets] = useState<WidgetItem[]>(DEFAULT_WIDGETS);
  
  const { toast } = useToast();

  // Load saved dashboard settings
  useEffect(() => {
    async function loadDashboardSettings() {
      try {
        setIsLoading(true);
        const response = await fetch('/api/dashboard/settings');
        
        if (response.ok) {
          const data = await response.json();
          
          if (data.widgetsConfig && data.widgetsConfig !== '{}') {
            try {
              const config = JSON.parse(data.widgetsConfig);
              if (config.widgets && Array.isArray(config.widgets)) {
                setWidgets(config.widgets);
              }
            } catch (e) {
              console.error('Error parsing dashboard configuration:', e);
              // Fall back to defaults if parsing fails
              setWidgets(DEFAULT_WIDGETS);
            }
          }
        }
      } catch (error) {
        console.error('Error loading dashboard settings:', error);
      } finally {
        setIsLoading(false);
      }
    }
    
    loadDashboardSettings();
  }, []);

  // Save dashboard configuration
  const saveDashboard = async () => {
    try {
      const response = await fetch('/api/dashboard/settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          widgetsConfig: JSON.stringify({
            widgets: widgets
          })
        }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to save dashboard settings');
      }
      
      toast({
        title: "ذخیره‌سازی موفق",
        description: "چیدمان داشبورد شما با موفقیت ذخیره شد"
      });
      
      setIsEditing(false);
    } catch (error) {
      console.error('Error saving dashboard settings:', error);
      toast({
        variant: "destructive",
        title: "خطا در ذخیره‌سازی",
        description: "در ذخیره‌سازی داشبورد مشکلی پیش آمد"
      });
    }
  };
  
  // Add a new widget
  const addWidget = (widgetType: string) => {
    const newWidget: WidgetItem = {
      id: `widget-${Date.now()}`,
      type: widgetType,
      settings: { 
        title: getWidgetTitle(widgetType)
      }
    };
    
    setWidgets([...widgets, newWidget]);
    setIsCatalogOpen(false);
    
    toast({
      title: "ابزارک اضافه شد",
      description: `ابزارک ${getWidgetTitle(widgetType)} به داشبورد اضافه شد`
    });
  };
  
  // Remove a widget
  const removeWidget = (id: string) => {
    setWidgets(widgets.filter(w => w.id !== id));
    
    toast({
      title: "ابزارک حذف شد",
      description: "ابزارک از داشبورد شما حذف شد"
    });
  };
  
  // Reset dashboard to defaults
  const resetDashboard = () => {
    setWidgets(DEFAULT_WIDGETS);
    
    toast({
      title: "بازنشانی",
      description: "داشبورد به وضعیت پیش‌فرض بازگردانده شد"
    });
  };
  
  // Update widget settings
  const updateWidgetSettings = (id: string, settings: Record<string, any>) => {
    setWidgets(widgets.map(widget => 
      widget.id === id 
        ? { ...widget, settings: { ...widget.settings, ...settings } }
        : widget
    ));
  };
  
  // Helper to get title based on widget type
  const getWidgetTitle = (type: string): string => {
    switch (type) {
      case 'irtWallet': return 'موجودی ریالی';
      case 'goldWallet': return 'موجودی طلا';
      case 'goldChart': return 'روند قیمت طلا';
      case 'notifications': return 'اعلان‌ها';
      case 'quickActions': return 'دسترسی سریع';
      case 'activeOrders': return 'سفارشات فعال';
      case 'rewards': return 'امتیازات';
      case 'recentTransactions': return 'تراکنش‌های اخیر';
      case 'portfolioChart': return 'ارزش سبد دارایی';
      case 'walletSummary': return 'خلاصه موجودی';
      default: return 'ابزارک';
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Dashboard Header and Controls */}
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">داشبورد شخصی</h2>
        
        <div className="flex space-x-2">
          {isEditing ? (
            <>
              <Button 
                onClick={saveDashboard}
                className="ml-2"
              >
                ذخیره‌سازی
              </Button>
              
              <Button 
                variant="outline"
                onClick={() => setIsCatalogOpen(true)}
                className="ml-2"
              >
                افزودن ابزارک
              </Button>
              
              <Button 
                variant="outline"
                onClick={resetDashboard}
                className="ml-2"
              >
                بازنشانی
              </Button>
              
              <Button 
                variant="ghost"
                onClick={() => setIsEditing(false)}
              >
                انصراف
              </Button>
            </>
          ) : (
            <Button 
              variant="outline"
              onClick={() => setIsEditing(true)}
            >
              ویرایش داشبورد
            </Button>
          )}
        </div>
      </div>
      
      {/* Dashboard Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {widgets.map((widget) => (
          <div 
            key={widget.id}
            className={`
              ${widget.type === 'goldChart' ? 'col-span-2 row-span-2' : ''}
              ${isEditing ? 'shadow-md' : ''}
            `}
          >
            <Widget 
              widget={widget}
              isEditing={isEditing}
              onRemove={() => removeWidget(widget.id)}
              onSettingsUpdate={(settings) => updateWidgetSettings(widget.id, settings)}
            />
          </div>
        ))}
        
        {widgets.length === 0 && (
          <div className="col-span-full flex flex-col items-center justify-center p-12 border-2 border-dashed border-muted-foreground/30 rounded-lg">
            <p className="text-muted-foreground mb-4">هیچ ابزارکی در داشبورد شما وجود ندارد</p>
            <Button onClick={() => setIsCatalogOpen(true)}>
              افزودن اولین ابزارک
            </Button>
          </div>
        )}
      </div>
      
      {/* Widget Catalog */}
      <WidgetCatalog
        open={isCatalogOpen} 
        onOpenChange={setIsCatalogOpen}
        onAddWidget={addWidget}
      />
    </div>
  );
} 