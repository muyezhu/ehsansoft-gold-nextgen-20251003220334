"use client";

import React, { useState } from 'react';
import { WidgetConfig, useDashboard } from '@/lib/dashboard/dashboard-context';
import { Settings, X, ChevronDown, ChevronUp } from 'lucide-react';
import { WidgetConfigModal } from './WidgetConfigModal';

interface WidgetProps {
  widget: WidgetConfig;
  isEditing: boolean;
  onRemove: () => void;
}

export function Widget({ widget, isEditing, onRemove }: WidgetProps) {
  const { updateWidgetSettings } = useDashboard();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);

  // Render specific widget content based on type
  const renderWidgetContent = () => {
    if (isCollapsed) return null;

    switch (widget.type) {
      case 'price-ticker':
        return <PriceTickerWidget widget={widget} />;
      case 'wallet-summary':
        return <WalletSummaryWidget widget={widget} />;
      case 'transaction-history':
        return <TransactionHistoryWidget widget={widget} />;
      case 'quick-actions':
        return <QuickActionsWidget widget={widget} />;
      case 'market-overview':
        return <MarketOverviewWidget widget={widget} />;
      case 'news':
        return <NewsWidget widget={widget} />;
      case 'notifications':
        return <NotificationsWidget widget={widget} />;
      case 'favorites':
        return <FavoritesWidget widget={widget} />;
      case 'chart':
        return <ChartWidget widget={widget} />;
      default:
        return (
          <div className="flex items-center justify-center h-full">
            <p className="text-muted-foreground">ویجت ناشناخته</p>
          </div>
        );
    }
  };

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
    <div className="h-full flex flex-col">
      {/* Widget header */}
      <div className="p-3 bg-muted flex items-center justify-between">
        <div className="flex items-center">
          <h3 className="font-medium text-sm">{widget.title}</h3>
        </div>
        <div className="flex items-center space-x-1">
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-1 text-muted-foreground hover:text-foreground rounded"
          >
            {isCollapsed ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronUp className="w-4 h-4" />
            )}
          </button>
          {isEditing && (
            <>
              <button
                onClick={() => setIsConfigModalOpen(true)}
                className="p-1 text-muted-foreground hover:text-foreground rounded widget-settings-button"
              >
                <Settings className="w-4 h-4" />
              </button>
              <button
                onClick={onRemove}
                className="p-1 text-muted-foreground hover:text-destructive rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Widget content */}
      <div className="flex-1 p-3 overflow-auto">
        {renderWidgetContent()}
      </div>

      {/* Configuration modal */}
      <WidgetConfigModal
        widget={widget}
        open={isConfigModalOpen}
        onClose={() => setIsConfigModalOpen(false)}
        onSave={handleSettingsUpdate}
      />
    </div>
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