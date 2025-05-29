"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { useDashboard, WidgetConfig } from '@/lib/dashboard/dashboard-context';
import { Widget } from './Widget';
import { DashboardTour } from './DashboardTour';
import { Plus, Settings, RotateCcw, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from '@/components/ui/use-toast';
import dynamic from 'next/dynamic';
import { Responsive, WidthProvider } from 'react-grid-layout';
import { WidgetCatalog } from './WidgetCatalog';
import { v4 as uuidv4 } from 'uuid';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';
import { DashboardWidget } from './DashboardWidget';

// Dynamically import ReactGridLayout to avoid SSR issues
const ReactGridLayout = dynamic(
  () => import('react-grid-layout').then((mod) => mod.Responsive),
  { ssr: false }
);

// Import ResizeHandle for custom resize component
const ResizeHandle = dynamic(
  () => import('react-grid-layout').then((mod) => {
    const RGL = mod.default;
    return () => (
      <div className="react-resizable-handle react-resizable-handle-se">
        <div className="w-4 h-4 bg-primary/20 rounded-br-lg flex items-center justify-center">
          <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor">
            <path d="M0 8h2v2H0zM3 5h2v2H3zM6 2h2v2H6zM3 8h2v2H3zM6 5h2v2H6zM6 8h2v2H6z" />
          </svg>
        </div>
      </div>
    );
  }),
  { ssr: false }
);

const ResponsiveGridLayout = WidthProvider(Responsive);

interface DashboardGridProps {
  className?: string;
  initialLayouts: Record<string, any>;
  initialWidgets: WidgetConfig[];
  defaultLayouts: Record<string, any>;
  onSaveLayout: (layouts: Record<string, any>, widgets: WidgetConfig[]) => Promise<void>;
  isLoading?: boolean;
}

export function DashboardGrid({
  className = '',
  initialLayouts,
  initialWidgets,
  defaultLayouts,
  onSaveLayout,
  isLoading = false,
}: DashboardGridProps) {
  const { widgets, updateWidgetPosition, removeWidget, resetDashboard } = useDashboard();
  const [mounted, setMounted] = useState(false);
  const [layouts, setLayouts] = useState(initialLayouts);
  const [isEditing, setIsEditing] = useState(false);
  const [isAddingWidget, setIsAddingWidget] = useState(false);
  const [showFirstTimeHelp, setShowFirstTimeHelp] = useState(widgets.length === 0);
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Set mounted state on client side
  useEffect(() => {
    setMounted(true);
  }, []);

  // Update layouts when initialLayouts change (e.g. from server)
  useEffect(() => {
    if (initialLayouts && Object.keys(initialLayouts).length > 0) {
      setLayouts(initialLayouts);
    }
  }, [initialLayouts]);

  // Update widgets when initialWidgets change
  useEffect(() => {
    if (initialWidgets && initialWidgets.length > 0) {
      setWidgets(initialWidgets);
    }
  }, [initialWidgets]);

  // Handle layout change from grid
  const handleLayoutChange = useCallback((currentLayout: any, allLayouts: any) => {
    if (!isEditing) return;
    setLayouts(allLayouts);
  }, [isEditing]);

  const handleSaveLayout = async () => {
    try {
      setSaving(true);
      await onSaveLayout(layouts, widgets);
      setIsEditing(false);
      toast({
        title: "ذخیره شد",
        description: "تغییرات با موفقیت ذخیره شدند",
      });
    } catch (error) {
      console.error('Error saving layout:', error);
      toast({
        title: "خطا",
        description: "در ذخیره تغییرات مشکلی پیش آمد",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleResetLayout = () => {
    setLayouts(defaultLayouts);
    setWidgets(initialWidgets);
    toast({
      title: "بازنشانی",
      description: "چیدمان داشبورد به حالت پیش‌فرض بازگشت",
    });
  };

  const handleAddWidget = (widgetType: string) => {
    // Create a new widget configuration
    const newWidget: WidgetConfig = {
      id: uuidv4(),
      type: widgetType,
      settings: {}
    };
    
    // Add it to the widgets array
    setWidgets(prev => [...prev, newWidget]);
    
    // Get current breakpoint
    const currentBreakpoint = window.innerWidth >= 1200 ? 'lg' : 
                             window.innerWidth >= 996 ? 'md' : 
                             window.innerWidth >= 768 ? 'sm' : 'xs';
    
    // Find a good position for the new widget
    // For simplicity, we'll place it at the bottom
    const currentBreakpointLayout = layouts[currentBreakpoint] || [];
    let maxY = 0;
    
    for (const item of currentBreakpointLayout) {
      const itemBottom = item.y + item.h;
      if (itemBottom > maxY) {
        maxY = itemBottom;
      }
    }
    
    // Add a layout item for the new widget
    const newLayoutItem = {
      i: newWidget.id,
      x: 0,
      y: maxY,
      w: currentBreakpoint === 'xs' ? 4 : currentBreakpoint === 'sm' ? 6 : 6,
      h: 2,
      minW: 2,
      minH: 1
    };
    
    // Update layouts for all breakpoints
    const updatedLayouts = { ...layouts };
    
    for (const breakpoint of ['lg', 'md', 'sm', 'xs']) {
      if (!updatedLayouts[breakpoint]) {
        updatedLayouts[breakpoint] = [];
      }
      
      if (breakpoint === currentBreakpoint) {
        updatedLayouts[breakpoint] = [...updatedLayouts[breakpoint], newLayoutItem];
      } else {
        // For other breakpoints, adjust the position accordingly
        const multiplier = 
          breakpoint === 'lg' ? 1.5 : 
          breakpoint === 'md' ? 1.25 : 
          breakpoint === 'sm' ? 1 : 0.75;
        
        updatedLayouts[breakpoint] = [
          ...updatedLayouts[breakpoint], 
          {
            ...newLayoutItem,
            w: Math.max(2, Math.round(newLayoutItem.w * multiplier)),
            x: 0
          }
        ];
      }
    }
    
    setLayouts(updatedLayouts);
    
    toast({
      title: "ابزارک اضافه شد",
      description: "ابزارک جدید به داشبورد شما اضافه شد",
    });
  };

  const handleRemoveWidget = (widgetId: string) => {
    // Remove the widget from the widgets array
    setWidgets(prev => prev.filter(widget => widget.id !== widgetId));
    
    // Remove the widget from all layouts
    const updatedLayouts = { ...layouts };
    
    for (const breakpoint of Object.keys(updatedLayouts)) {
      updatedLayouts[breakpoint] = updatedLayouts[breakpoint].filter(
        (item: any) => item.i !== widgetId
      );
    }
    
    setLayouts(updatedLayouts);
    
    toast({
      title: "ابزارک حذف شد",
      description: "ابزارک از داشبورد شما حذف شد",
    });
  };

  const handleWidgetSettingsUpdate = (widgetId: string, newSettings: Record<string, any>) => {
    setWidgets(prev => 
      prev.map(widget => 
        widget.id === widgetId 
          ? { ...widget, settings: { ...widget.settings, ...newSettings } }
          : widget
      )
    );
  };

  const handleTourComplete = () => {
    console.log('Tour completed');
  };
  
  if (!mounted || isLoading) {
    return (
      <div className="container mx-auto p-6 flex justify-center items-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className={`p-4 ${className}`}>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Personal Dashboard</h2>
        <div className="flex space-x-2">
          <Button
            onClick={() => setIsAddingWidget(!isAddingWidget)}
            variant="default"
            className="flex items-center add-widget-button"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Widget
          </Button>
          <Button
            onClick={() => setIsEditing(!isEditing)}
            variant={isEditing ? "success" : "outline"}
            className="flex items-center edit-dashboard-button"
          >
            <Settings className="mr-2 h-4 w-4" />
            {isEditing ? 'Done Editing' : 'Edit Dashboard'}
          </Button>
          {isEditing && (
            <Button
              onClick={handleResetLayout}
              variant="destructive"
              className="flex items-center"
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              Reset
            </Button>
          )}
        </div>
      </div>

      {isAddingWidget && (
        <WidgetSelector onClose={() => setIsAddingWidget(false)} />
      )}

      <div className="bg-card rounded-xl p-4 shadow-sm">
        {widgets.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground mb-4">You haven't added any widgets to your dashboard yet</p>
            <Button
              onClick={() => setIsAddingWidget(true)}
              className="flex items-center"
            >
              <Plus className="mr-2 h-4 w-4" />
              Add Your First Widget
            </Button>
          </div>
        ) : (
          <>
            {isEditing && (
              <Alert className="mb-4 bg-muted/50">
                <AlertDescription>
                  You can drag widgets to rearrange them or resize them using the corner handle. Click on the settings icon to configure a widget's options.
                </AlertDescription>
              </Alert>
            )}
            <ResponsiveGridLayout
              className="layout"
              layouts={layouts}
              breakpoints={{ lg: 1200, md: 996, sm: 768, xs: 480 }}
              cols={{ lg: 12, md: 8, sm: 6, xs: 4 }}
              rowHeight={100}
              isDraggable={isEditing}
              isResizable={isEditing}
              onLayoutChange={handleLayoutChange}
              margin={[16, 16]}
            >
              {widgets.map((widget) => (
                <div key={widget.id} data-grid={layouts?.lg?.find((l: any) => l.i === widget.id)}>
                  <DashboardWidget
                    widget={widget}
                    isEditing={isEditing}
                    onRemove={() => handleRemoveWidget(widget.id)}
                    onSettingsUpdate={(settings: Record<string, any>) => 
                      handleWidgetSettingsUpdate(widget.id, settings)
                    }
                  />
                </div>
              ))}
            </ResponsiveGridLayout>
          </>
        )}
      </div>
      
      {/* Dashboard Tour */}
      <DashboardTour onComplete={handleTourComplete} />

      {isEditing && (
        <div className="mt-4 flex justify-center">
          <Button
            variant="outline"
            size="lg"
            className="flex items-center border-dashed border-2"
            onClick={() => setIsCatalogOpen(true)}
          >
            <Plus className="mr-2 h-5 w-5" />
            افزودن ابزارک جدید
          </Button>
        </div>
      )}
      
      <WidgetCatalog
        open={isCatalogOpen}
        onOpenChange={setIsCatalogOpen}
        onAddWidget={handleAddWidget}
      />
    </div>
  );
}

// Widget selector component for adding new widgets
function WidgetSelector({ onClose }: { onClose: () => void }) {
  const { addWidget } = useDashboard();
  
  // Get widget templates from context
  const widgetTypes = [
    { type: 'price-ticker', title: 'Price Ticker', icon: '📈', description: 'Shows current prices for various assets' },
    { type: 'wallet-summary', title: 'Wallet Summary', icon: '💰', description: 'Displays your wallet balance and assets' },
    { type: 'transaction-history', title: 'Transaction History', icon: '📝', description: 'Lists your recent transactions' },
    { type: 'quick-actions', title: 'Quick Actions', icon: '⚡', description: 'Provides quick access to common actions' },
    { type: 'market-overview', title: 'Market Overview', icon: '📊', description: 'Shows market trends and summary' },
    { type: 'news', title: 'Latest News', icon: '📰', description: 'Displays latest news and updates' },
    { type: 'notifications', title: 'Notifications', icon: '🔔', description: 'Shows your recent notifications' },
    { type: 'favorites', title: 'Favorites', icon: '⭐', description: 'Displays your favorite items' },
    { type: 'chart', title: 'Price Chart', icon: '📉', description: 'Shows detailed price charts' },
  ];

  const handleAddWidget = (type: string) => {
    // Find the template from our dashboard context
    const template = Object.values(widgetTypes).find((w) => w.type === type);
    if (template) {
      addWidget({
        type,
        title: template.title,
        size: 'medium',
        settings: {},
      });
      onClose();
      
      toast({
        title: "Widget Added",
        description: `${template.title} has been added to your dashboard.`,
      });
    }
  };

  return (
    <div className="bg-card rounded-xl p-4 shadow-md mb-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-bold">Add New Widget</h3>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {widgetTypes.map((widget) => (
          <button
            key={widget.type}
            onClick={() => handleAddWidget(widget.type)}
            className="flex flex-col items-center p-6 bg-background hover:bg-muted rounded-lg transition-colors text-left"
          >
            <div className="flex items-center w-full mb-2">
              <span className="text-2xl mr-3">{widget.icon}</span>
              <span className="font-medium">{widget.title}</span>
            </div>
            <p className="text-xs text-muted-foreground">{widget.description}</p>
          </button>
        ))}
      </div>
    </div>
  );
} 