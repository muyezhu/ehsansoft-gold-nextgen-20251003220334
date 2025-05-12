'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Settings, X } from 'lucide-react';
import { WidgetSettings } from './WidgetSettings';
import { MarketTrendsWidget } from './widgets/MarketTrendsWidget';
import { NotificationsWidget } from './widgets/NotificationsWidget';

interface WidgetConfig {
  id: string;
  type: string;
  settings?: Record<string, any>;
}

interface DashboardWidgetProps {
  widget: WidgetConfig;
  isEditing: boolean;
  onRemove: () => void;
  onSettingsUpdate: (settings: Record<string, any>) => void;
}

export function DashboardWidget({ widget, isEditing, onRemove, onSettingsUpdate }: DashboardWidgetProps) {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Get widget title based on type
  const getWidgetTitle = () => {
    switch (widget.type) {
      case 'irtWallet':
        return widget.settings?.title || 'موجودی ریالی';
      case 'goldWallet':
        return widget.settings?.title || 'موجودی طلا';
      case 'goldChart':
        return widget.settings?.title || 'روند قیمت طلا';
      case 'notifications':
        return widget.settings?.title || 'اعلان‌ها';
      case 'quickActions':
        return widget.settings?.title || 'دسترسی سریع';
      case 'activeOrders':
        return widget.settings?.title || 'سفارشات فعال';
      case 'rewards':
        return widget.settings?.title || 'امتیازات';
      case 'recentTransactions':
        return widget.settings?.title || 'تراکنش‌های اخیر';
      default:
        return widget.settings?.title || 'ابزارک';
    }
  };

  // Render the appropriate widget based on type
  const renderWidgetContent = () => {
    // If widget should not be visible, show placeholder
    if (widget.settings?.isVisible === false) {
      return (
        <div className="flex items-center justify-center h-full p-6 text-muted-foreground">
          <p>ابزارک در حالت مخفی است</p>
        </div>
      );
    }

    switch (widget.type) {
      case 'goldChart':
        return <MarketTrendsWidget />;
      case 'notifications':
        return <NotificationsWidget />;
      // Other widget types will be rendered based on the widgets defined in the page components
      default:
        return (
          <div className="flex items-center justify-center h-full">
            <p className="text-muted-foreground">محتوای ابزارک {getWidgetTitle()}</p>
          </div>
        );
    }
  };

  // Apply widget style settings
  const getWidgetStyles = () => {
    const styles: Record<string, string> = {};
    
    if (widget.settings?.backgroundColor) {
      styles.backgroundColor = widget.settings.backgroundColor;
    }
    
    if (widget.settings?.borderRadius) {
      styles.borderRadius = `${widget.settings.borderRadius}px`;
    }
    
    let shadowClass = '';
    switch (widget.settings?.shadow) {
      case 'sm':
        shadowClass = 'shadow-sm';
        break;
      case 'md':
        shadowClass = 'shadow-md';
        break;
      case 'lg':
        shadowClass = 'shadow-lg';
        break;
      case 'none':
        shadowClass = '';
        break;
      default:
        shadowClass = 'shadow';
    }
    
    return { 
      style: styles,
      shadowClass
    };
  };

  const { style, shadowClass } = getWidgetStyles();
  const showHeader = widget.settings?.showHeader !== false;

  return (
    <Card 
      className={`h-full overflow-hidden ${shadowClass} ${isEditing ? 'ring-2 ring-primary/30' : ''}`}
      style={style}
    >
      {(showHeader || isEditing) && (
        <CardHeader className="py-2 px-3">
          <div className="flex justify-between items-center">
            <CardTitle className="text-base font-medium">{getWidgetTitle()}</CardTitle>
            {isEditing && (
              <div className="flex items-center space-x-1">
                <Button 
                  variant="ghost" 
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => setIsSettingsOpen(true)}
                >
                  <Settings className="h-3.5 w-3.5" />
                </Button>
                <Button 
                  variant="ghost" 
                  size="icon"
                  className="h-7 w-7"
                  onClick={onRemove}
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </div>
        </CardHeader>
      )}
      <CardContent className={`${showHeader ? 'p-3 pt-0' : 'p-3'} h-[calc(100%-40px)]`}>
        {renderWidgetContent()}
      </CardContent>

      {/* Widget Settings Dialog */}
      <WidgetSettings
        open={isSettingsOpen}
        onOpenChange={setIsSettingsOpen}
        widgetId={widget.id}
        widgetType={widget.type}
        currentSettings={widget.settings || {}}
        onSettingsUpdate={onSettingsUpdate}
      />
    </Card>
  );
} 