"use client";

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { WidgetCatalog } from './WidgetCatalog';
import { toast } from '@/components/ui/use-toast';

// Define our local WidgetConfig interface
interface WidgetConfig {
  id: string;
  type: string;
  title?: string;
  settings?: Record<string, any>;
}

interface DashboardControlsProps {
  onSaveLayout: (layouts: Record<string, any>, widgets: WidgetConfig[]) => Promise<void>;
  defaultLayouts: Record<string, any>;
  defaultWidgets: WidgetConfig[];
  className?: string;
  // New props to replace context usage
  isEditing?: boolean;
  widgets?: WidgetConfig[];
  layouts?: Record<string, any>;
  onEditingChange?: (isEditing: boolean) => void;
  onAddWidget?: (widgetType: string) => void;
  onResetDashboard?: () => void;
}

export function DashboardControls({
  onSaveLayout,
  defaultLayouts,
  defaultWidgets,
  className = '',
  isEditing = false,
  widgets = [],
  layouts = {},
  onEditingChange = () => {},
  onAddWidget = () => {},
  onResetDashboard = () => {}
}: DashboardControlsProps) {
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const handleSaveLayout = async () => {
    try {
      setIsSaving(true);
      await onSaveLayout(layouts, widgets);
      onEditingChange(false);
      toast({
        title: "ذخیره‌سازی موفق",
        description: "چیدمان داشبورد شما با موفقیت ذخیره شد"
      });
    } catch (error) {
      console.error('Error saving dashboard layout:', error);
      toast({
        title: "خطا",
        description: "در ذخیره‌سازی داشبورد مشکلی پیش آمد",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetDashboard = () => {
    onResetDashboard();
    toast({
      title: "بازنشانی",
      description: "داشبورد به وضعیت پیش‌فرض بازگردانده شد",
    });
  };

  const handleAddWidget = (widgetType: string) => {
    onAddWidget(widgetType);
    
    toast({
      title: "ابزارک اضافه شد",
      description: "ابزارک جدید به داشبورد اضافه شد"
    });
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
      default: return 'ابزارک';
    }
  };

  return (
    <div className={`flex space-x-2 ${className}`}>
      {isEditing ? (
        <>
          <Button
            onClick={handleSaveLayout}
            disabled={isSaving}
            className="flex items-center"
          >
            {isSaving ? 
              <span className="mr-2 animate-spin">⟳</span> : 
              <span className="mr-2">💾</span>
            }
            ذخیره‌سازی
          </Button>
          
          <Button
            variant="outline"
            onClick={() => setIsCatalogOpen(true)}
            className="flex items-center"
          >
            <span className="mr-2">+</span>
            افزودن ابزارک
          </Button>
          
          <Button
            variant="outline"
            onClick={handleResetDashboard}
            className="flex items-center"
          >
            <span className="mr-2">↺</span>
            بازنشانی
          </Button>
          
          <Button
            variant="ghost"
            onClick={() => onEditingChange(false)}
          >
            انصراف
          </Button>
        </>
      ) : (
        <Button
          variant="outline"
          onClick={() => onEditingChange(true)}
          className="flex items-center"
        >
          <span className="mr-2">⚙️</span>
          ویرایش داشبورد
        </Button>
      )}
      
      {/* Widget Catalog Modal */}
      <WidgetCatalog
        open={isCatalogOpen}
        onOpenChange={setIsCatalogOpen}
        onAddWidget={handleAddWidget}
      />
    </div>
  );
} 