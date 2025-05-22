"use client";

import React, { useState, useEffect } from 'react';
import { WidgetConfig, useDashboard } from '@/lib/dashboard/dashboard-context';
import { Settings as SettingsIcon, X as XIcon, ChevronDown as ChevronDownIcon, ChevronUp as ChevronUpIcon, LineChart as LineChartIcon, BarChart as BarChartIcon } from 'lucide-react';
import { WidgetConfigModal } from './WidgetConfigModal';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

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
      case 'goldChart':
        return <ChartWidget widget={widget} />;
      case 'irtWallet':
        return <IrtWalletWidget widget={widget} />;
      case 'goldWallet':
        return <GoldWalletWidget widget={widget} />;
      case 'portfolioChart':
        return <PortfolioChartWidget widget={widget} />;
      case 'notifications':
        return <NotificationsWidget widget={widget} />;
      case 'recentTransactions':
        return <RecentTransactionsWidget widget={widget} />;
      case 'quickActions':
        return <QuickActionsWidget widget={widget} />;
      case 'activeOrders':
        return <ActiveOrdersWidget widget={widget} />;
      case 'rewards':
        return <RewardsWidget widget={widget} />;
      case 'walletSummary':
        return <WalletSummaryWidget widget={widget} />;
      default:
        return (
          <div className="flex items-center justify-center h-full">
            <p className="text-muted-foreground">ویجت ناشناخته: {widget.type}</p>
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
              <ChevronDownIcon className="w-4 h-4" />
            ) : (
              <ChevronUpIcon className="w-4 h-4" />
            )}
          </button>
          {isEditing && (
            <>
              <button
                onClick={() => setIsConfigModalOpen(true)}
                className="p-1 text-muted-foreground hover:text-foreground rounded widget-settings-button"
              >
                <SettingsIcon className="w-4 h-4" />
              </button>
              <button
                onClick={onRemove}
                className="p-1 text-muted-foreground hover:text-destructive rounded"
              >
                <XIcon className="w-4 h-4" />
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

// Dynamic Wallet Widgets with real data fetching
function WalletSummaryWidget({ widget }: { widget: WidgetConfig }) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const response = await fetch('/api/wallet/balance');
        
        if (!response.ok) {
          throw new Error('Failed to load wallet data');
        }
        
        const result = await response.json();
        setData(result.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error fetching wallet data');
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, []);

  if (loading) {
    return <div className="animate-pulse space-y-4">
      <div className="bg-muted p-3 rounded-lg">
        <div className="h-4 bg-muted-foreground/25 rounded w-1/4 mb-2"></div>
        <div className="h-6 bg-muted-foreground/25 rounded w-1/2 mb-1"></div>
        <div className="h-4 bg-muted-foreground/25 rounded w-3/4"></div>
      </div>
      <div className="bg-muted p-3 rounded-lg">
        <div className="h-4 bg-muted-foreground/25 rounded w-1/4 mb-2"></div>
        <div className="h-6 bg-muted-foreground/25 rounded w-1/2"></div>
      </div>
    </div>;
  }

  if (error) {
    return <div className="text-destructive">Error: {error}</div>;
  }

  return (
    <div className="space-y-4">
      <div className="bg-muted p-3 rounded-lg">
        <div className="text-sm text-muted-foreground">موجودی طلا</div>
        <div className="text-2xl font-bold">{data?.gold?.balance.toFixed(4)} گرم</div>
        <div className="text-sm text-success">معادل {(data?.gold?.valueInIrt / 10000).toLocaleString()} تومان</div>
      </div>
      <div className="bg-muted p-3 rounded-lg">
        <div className="text-sm text-muted-foreground">موجودی نقدی</div>
        <div className="text-2xl font-bold">{(data?.irt?.balance / 10000).toLocaleString()} تومان</div>
      </div>
    </div>
  );
}

function IrtWalletWidget({ widget }: { widget: WidgetConfig }) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch('/api/wallet/balance');
        if (!response.ok) throw new Error('Failed to fetch wallet data');
        const result = await response.json();
        setData(result.data);
      } catch (error) {
        console.error('Error fetching IRT wallet data:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, []);

  if (loading) {
    return <div className="animate-pulse space-y-2">
      <div className="h-6 bg-muted-foreground/25 rounded w-1/2"></div>
      <div className="h-8 bg-muted-foreground/25 rounded w-3/4"></div>
    </div>;
  }

  return (
    <div className="space-y-2">
      <div className="text-sm text-muted-foreground">موجودی حساب ریالی</div>
      <div className="text-2xl font-bold">{data?.irt ? (data.irt.balance / 10000).toLocaleString() : 0} تومان</div>
      {data?.irt?.pendingDeposits > 0 && (
        <div className="text-sm text-muted-foreground">
          <span className="text-amber-500">در حال واریز: {(data.irt.pendingDeposits / 10000).toLocaleString()} تومان</span>
        </div>
      )}
      
      <div className="pt-3 flex space-x-2">
        <Button size="sm" variant="default" className="flex-1">افزایش موجودی</Button>
        <Button size="sm" variant="outline" className="flex-1">برداشت</Button>
      </div>
    </div>
  );
}

function GoldWalletWidget({ widget }: { widget: WidgetConfig }) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch('/api/wallet/balance');
        if (!response.ok) throw new Error('Failed to fetch wallet data');
        const result = await response.json();
        setData(result.data);
      } catch (error) {
        console.error('Error fetching gold wallet data:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, []);

  if (loading) {
    return <div className="animate-pulse space-y-2">
      <div className="h-6 bg-muted-foreground/25 rounded w-1/2"></div>
      <div className="h-8 bg-muted-foreground/25 rounded w-3/4"></div>
      <div className="h-4 bg-muted-foreground/25 rounded w-1/2"></div>
    </div>;
  }

  return (
    <div className="space-y-2">
      <div className="text-sm text-muted-foreground">موجودی طلا</div>
      <div className="text-2xl font-bold">{data?.gold ? data.gold.balance.toFixed(4) : 0} گرم</div>
      <div className="text-sm text-success">معادل {data?.gold ? (data.gold.valueInIrt / 10000).toLocaleString() : 0} تومان</div>
      
      {data?.gold?.pendingTransactions > 0 && (
        <div className="text-sm text-amber-500 mt-1">
          در انتظار تسویه: {data.gold.pendingTransactions.toFixed(4)} گرم
        </div>
      )}
      
      <div className="pt-3 flex space-x-2">
        <Button size="sm" variant="default" className="flex-1">خرید طلا</Button>
        <Button size="sm" variant="outline" className="flex-1">فروش طلا</Button>
      </div>
    </div>
  );
}

function RecentTransactionsWidget({ widget }: { widget: WidgetConfig }) {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const limit = widget.settings?.pageSize || 5;

  useEffect(() => {
    const fetchTransactions = async () => {
      try {
        const response = await fetch(`/api/transactions?limit=${limit}`);
        if (!response.ok) throw new Error('Failed to fetch transactions');
        const result = await response.json();
        setTransactions(result.data);
      } catch (error) {
        console.error('Error fetching transactions:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchTransactions();
  }, [limit]);

  if (loading) {
    return <div className="space-y-3">
      {Array.from({ length: limit }).map((_, i) => (
        <div key={i} className="flex justify-between animate-pulse">
          <div className="space-y-1">
            <div className="h-4 bg-muted-foreground/25 rounded w-20"></div>
            <div className="h-3 bg-muted-foreground/25 rounded w-16"></div>
          </div>
          <div className="h-4 bg-muted-foreground/25 rounded w-24"></div>
        </div>
      ))}
    </div>;
  }

  if (transactions.length === 0) {
    return <div className="text-center py-4 text-muted-foreground">
      تراکنشی یافت نشد
    </div>;
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('fa-IR').format(date);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-success';
      case 'pending': return 'text-amber-500';
      case 'failed': return 'text-destructive';
      default: return 'text-muted-foreground';
    }
  };

  const getAmountColor = (type: string) => {
    switch (type) {
      case 'deposit':
      case 'sell': return 'text-success';
      case 'buy':
      case 'withdraw': return 'text-destructive';
      default: return '';
    }
  };

  return (
    <div className="space-y-3">
      {transactions.map((tx, i) => (
        <div key={tx.id} className="flex justify-between border-b border-border pb-2">
          <div>
            <div className="text-sm font-medium">
              {tx.description}
            </div>
            <div className="text-xs text-muted-foreground flex items-center">
              {formatDate(tx.timestamp)}
              <span className={`ml-2 text-[10px] px-1 rounded ${getStatusColor(tx.status)}`}>
                {tx.status === 'completed' ? 'انجام شده' : 
                 tx.status === 'pending' ? 'در حال انجام' : 'ناموفق'}
              </span>
            </div>
          </div>
          <div className={`text-sm font-medium ${getAmountColor(tx.type)}`}>
            {tx.type === 'deposit' || tx.type === 'sell' ? '+' : '-'}{(tx.amount / 10000).toLocaleString()} تومان
          </div>
        </div>
      ))}
      
      <div className="mt-2 pt-2 border-t border-border">
        <Button variant="ghost" size="sm" className="text-xs text-primary w-full">
          مشاهده تمام تراکنش‌ها
        </Button>
      </div>
    </div>
  );
}

function NotificationsWidget({ widget }: { widget: WidgetConfig }) {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const limit = widget.settings?.limit || 5;
  const showUnreadOnly = widget.settings?.showUnreadOnly === true;
  
  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const filter = showUnreadOnly ? 'unread' : 'all';
        const response = await fetch(`/api/notifications?filter=${filter}&limit=${limit}`);
        if (!response.ok) throw new Error('Failed to fetch notifications');
        const result = await response.json();
        setNotifications(result.data);
      } catch (error) {
        console.error('Error fetching notifications:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchNotifications();
  }, [limit, showUnreadOnly]);

  const markAsRead = async (id: string) => {
    try {
      await fetch('/api/notifications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ id })
      });
      // Update local state to mark as read
      setNotifications(notifications.map(notification => 
        notification.id === id ? { ...notification, isRead: true } : notification
      ));
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  if (loading) {
    return <div className="space-y-3">
      {Array.from({ length: limit }).map((_, i) => (
        <div key={i} className="bg-muted p-2 rounded-lg animate-pulse">
          <div className="h-4 bg-muted-foreground/25 rounded w-3/4 mb-1"></div>
          <div className="h-3 bg-muted-foreground/25 rounded w-1/2"></div>
        </div>
      ))}
    </div>;
  }

  if (notifications.length === 0) {
    return <div className="text-center py-4 text-muted-foreground">
      اعلانی یافت نشد
    </div>;
  }

  return (
    <div className="space-y-2">
      {notifications.map(notification => (
        <div 
          key={notification.id} 
          className={`bg-muted p-2 rounded-lg text-sm ${!notification.isRead ? 'border-r-2 border-primary' : ''}`}
          onClick={() => !notification.isRead && markAsRead(notification.id)}
        >
          <div className="font-medium">{notification.title}</div>
          <div className="text-xs text-muted-foreground">{notification.message}</div>
          <div className="text-xs text-muted-foreground mt-1">{notification.date}</div>
        </div>
      ))}
      
      <div className="mt-2 pt-2 border-t border-border">
        <Button variant="ghost" size="sm" className="text-xs text-primary w-full">
          مشاهده تمام اعلان‌ها
        </Button>
      </div>
    </div>
  );
}

function ChartWidget({ widget }: { widget: WidgetConfig }) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<string>(widget.settings?.period || 'day');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch(`/api/market/gold-price?period=${period}`);
        if (!response.ok) throw new Error('Failed to fetch gold price data');
        const result = await response.json();
        setData(result.data);
      } catch (error) {
        console.error('Error fetching gold price chart data:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, [period]);

  if (loading) {
    return <div className="h-[150px] bg-muted/20 rounded-md flex items-center justify-center animate-pulse">
      <div className="w-12 h-12 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
    </div>;
  }

  // In a real implementation, you would use a charting library like Chart.js or Recharts
  // For this example, we'll just render a placeholder
  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <div className="font-medium">قیمت فعلی: {data?.[data?.length - 1]?.price.toLocaleString()} تومان</div>
        <div className="flex space-x-1">
          {['day', 'week', 'month'].map((p) => (
            <Button
              key={p}
              size="sm"
              variant={p === period ? 'default' : 'outline'}
              onClick={() => setPeriod(p)}
              className="text-xs px-2 py-1 h-7"
            >
              {p === 'day' ? 'روز' : p === 'week' ? 'هفته' : 'ماه'}
            </Button>
          ))}
        </div>
      </div>
      <div className="h-[150px] bg-muted/20 rounded-md flex items-center justify-center">
        <LineChartIcon className="w-12 h-12 text-muted-foreground" />
      </div>
      <div className="text-xs text-muted-foreground text-center mt-2">
        {period === 'day' ? '24 ساعت گذشته' : 
         period === 'week' ? '7 روز گذشته' : 
         '30 روز گذشته'}
      </div>
    </div>
  );
}

function PortfolioChartWidget({ widget }: { widget: WidgetConfig }) {
  return <div className="h-[150px] bg-muted/20 rounded-md flex items-center justify-center">
    <BarChartIcon className="w-12 h-12 text-muted-foreground" />
    <span className="ml-2 text-muted-foreground">نمودار ارزش دارایی</span>
  </div>;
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
  
  const handleAction = (action: string) => {
    switch(action) {
      case 'buy':
        window.location.href = '/trading/buy';
        break;
      case 'sell':
        window.location.href = '/trading/sell';
        break;
      case 'deposit':
        window.location.href = '/funds/deposit';
        break;
      case 'withdraw':
        window.location.href = '/funds/withdraw';
        break;
      default:
        console.log(`Action ${action} not implemented`);
    }
  };
  
  return (
    <div className="grid grid-cols-2 gap-2">
      {actions.map(action => (
        <Button 
          key={action}
          onClick={() => handleAction(action)}
          variant={action === 'buy' ? 'default' : 'outline'}
          className="text-sm py-2 h-auto"
        >
          {getActionLabel(action)}
        </Button>
      ))}
    </div>
  );
}

// Placeholder implementations for other widget types
function ActiveOrdersWidget({ widget }: { widget: WidgetConfig }) {
  return (
    <div className="text-center py-6">
      <div className="text-muted-foreground">سفارشات فعال</div>
      <div className="mt-2">در حال حاضر سفارش فعالی ندارید</div>
    </div>
  );
}

function RewardsWidget({ widget }: { widget: WidgetConfig }) {
  return (
    <div className="text-center py-6">
      <div className="text-muted-foreground">امتیازات</div>
      <div className="text-2xl font-bold mt-2">320</div>
      <div className="text-sm text-muted-foreground">امتیاز قابل استفاده</div>
    </div>
  );
} 