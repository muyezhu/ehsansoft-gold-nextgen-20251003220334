"use client";

import React, { useState } from 'react';
import { WidgetConfig, useDashboard } from '@/lib/dashboard/dashboard-context';
import { Settings, X, ChevronDown, ChevronUp } from 'lucide-react';
import { WidgetConfigModal } from './WidgetConfigModal';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { WidgetSettings } from './WidgetSettings';
import { MarketTrendsWidget } from './widgets/MarketTrendsWidget';
import { NotificationsWidget } from './widgets/NotificationsWidget';
import { PortfolioChartWidget } from '../widgets/PortfolioChart';
import { RecentTransactionsWidget } from '../widgets/RecentTransactions';
import { WalletSummaryWidget } from '../widgets/WalletSummary';

interface WidgetProps {
  widget: {
    id: string;
    type: string;
    settings?: Record<string, any>;
  };
  isEditing: boolean;
  onRemove: () => void;
  onSettingsUpdate: (settings: Record<string, any>) => void;
}

export function Widget({ widget, isEditing, onRemove, onSettingsUpdate }: WidgetProps) {
  const { updateWidgetSettings } = useDashboard();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);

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
      case 'walletSummary':
        return widget.settings?.title || 'خلاصه موجودی طلا';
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
      case 'portfolioChart':
        return <PortfolioChartWidget widget={widget} />;
      case 'recentTransactions':
        return <RecentTransactionsWidget widget={widget} />;
      case 'irtWallet':
      case 'goldWallet':
      case 'walletSummary':
        return <WalletSummaryWidget widget={widget} />;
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

  const handleSettingsUpdate = (id: string, updatedSettings: Record<string, any>) => {
    // If title was updated, update it
    if (updatedSettings.title && updatedSettings.title !== widget.title) {
      updateWidgetSettings(id, { title: updatedSettings.title });
      delete updatedSettings.title;
    }
    
    // Update other settings
    if (Object.keys(updatedSettings).length > 0) {
      updateWidgetSettings(id, updatedSettings);
    }
  };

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

// Placeholder widget components
function PriceTickerWidget({ widget }: { widget: WidgetConfig }) {
  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center">
        <span className="text-sm">طلا (XAU/USD)</span>
        <span className="font-bold">2,241.30</span>
      </div>
      <div className="flex justify-between items-center">
        <span className="text-sm">دلار (USD/IRR)</span>
        <span className="font-bold">54,800</span>
      </div>
      <div className="flex justify-between items-center">
        <span className="text-sm">یورو (EUR/IRR)</span>
        <span className="font-bold">63,200</span>
      </div>
    </div>
  );
}

function WalletSummaryWidget({ widget }: { widget: WidgetConfig }) {
  return (
    <div className="space-y-4">
      <div className="bg-muted p-3 rounded-lg">
        <div className="text-sm text-muted-foreground">موجودی طلا</div>
        <div className="text-2xl font-bold">0.238 گرم</div>
        <div className="text-sm text-success">معادل 30,820,000 تومان</div>
      </div>
      <div className="bg-muted p-3 rounded-lg">
        <div className="text-sm text-muted-foreground">موجودی نقدی</div>
        <div className="text-2xl font-bold">15,750,000 تومان</div>
      </div>
    </div>
  );
}

function TransactionHistoryWidget({ widget }: { widget: WidgetConfig }) {
  const limit = widget.settings?.limit || 5;
  
  return (
    <div className="space-y-3">
      <div className="text-xs text-muted-foreground">
        {limit} تراکنش اخیر نمایش داده شده است
      </div>
      {Array.from({ length: Math.min(limit, 5) }).map((_, i) => (
        <div key={i} className="flex justify-between border-b border-border pb-2">
          <div>
            <div className="text-sm font-medium">
              {i % 2 === 0 ? 'خرید طلا' : 'فروش طلا'}
            </div>
            <div className="text-xs text-muted-foreground">
              {new Date().toLocaleDateString('fa-IR')}
            </div>
          </div>
          <div className={`text-sm font-medium ${i % 2 === 0 ? 'text-destructive' : 'text-success'}`}>
            {i % 2 === 0 ? '-' : '+'}{Math.floor(Math.random() * 1000000) + 500000} تومان
          </div>
        </div>
      ))}
      
      {widget.settings?.showFilters && (
        <div className="mt-2 pt-2 border-t border-border">
          <button className="text-xs text-primary hover:underline">
            فیلتر تراکنش‌ها
          </button>
        </div>
      )}
    </div>
  );
}

function QuickActionsWidget({ widget }: { widget: WidgetConfig }) {
  const actions = widget.settings?.actions || ['buy', 'sell', 'deposit', 'withdraw'];
  
  const getActionLabel = (action: string) => {
    switch(action) {
      case 'buy': return 'خرید طلا';
      case 'sell': return 'فروش طلا';
      case 'deposit': return 'افزایش موجودی';
      case 'withdraw': return 'برداشت وجه';
      default: return action;
    }
  };
  
  return (
    <div className="grid grid-cols-2 gap-2">
      {actions.map(action => (
        <button 
          key={action}
          className={`p-2 ${action === 'buy' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'} rounded-lg text-sm`}
        >
          {getActionLabel(action)}
        </button>
      ))}
    </div>
  );
}

// Placeholder implementations for other widget types
function MarketOverviewWidget({ widget }: { widget: WidgetConfig }) {
  return (
    <div className="text-center py-10">
      <div className="text-muted-foreground">نمودار بازار طلا</div>
    </div>
  );
}

function NewsWidget({ widget }: { widget: WidgetConfig }) {
  const limit = widget.settings?.limit || 3;
  
  return (
    <div className="space-y-3">
      {Array.from({ length: limit }).map((_, i) => (
        <div key={i} className="border-b border-border pb-2">
          <div className="text-sm font-medium">عنوان خبر شماره {i + 1}</div>
          <div className="text-xs text-muted-foreground">
            خلاصه خبر به صورت کوتاه در اینجا نمایش داده می‌شود...
          </div>
        </div>
      ))}
    </div>
  );
}

function NotificationsWidget({ widget }: { widget: WidgetConfig }) {
  const limit = widget.settings?.limit || 3;
  const showUnreadOnly = widget.settings?.showUnreadOnly !== false;
  
  return (
    <div className="space-y-2">
      {Array.from({ length: limit }).map((_, i) => (
        <div key={i} className="bg-muted p-2 rounded-lg text-sm">
          اعلان شماره {i + 1}: {i === 0 ? 'قیمت طلا به هدف شما رسید' : 'تراکنش شما با موفقیت انجام شد'}
          {showUnreadOnly && i === 0 && (
            <span className="ml-2 inline-block h-2 w-2 rounded-full bg-blue-500"></span>
          )}
        </div>
      ))}
    </div>
  );
}

function FavoritesWidget({ widget }: { widget: WidgetConfig }) {
  const items = widget.settings?.items || [];
  
  return (
    <div className="text-center py-6">
      {items.length > 0 ? (
        <div className="space-y-2">
          {items.map((item: string, i: number) => (
            <div key={i} className="p-2 bg-muted rounded-md text-sm">{item}</div>
          ))}
        </div>
      ) : (
        <div className="text-muted-foreground">هنوز آیتمی به علاقه‌مندی‌ها اضافه نشده است</div>
      )}
    </div>
  );
}

function ChartWidget({ widget }: { widget: WidgetConfig }) {
  const symbol = widget.settings?.symbol || 'XAU/USD';
  const period = widget.settings?.period || '1d';
  
  return (
    <div className="text-center py-10">
      <div className="text-muted-foreground">
        نمودار قیمت {symbol} ({period})
      </div>
    </div>
  );
} 