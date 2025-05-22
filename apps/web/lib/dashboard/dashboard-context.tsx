"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';

// Widget definitions
export interface WidgetConfig {
  id: string;
  type: string;
  title: string;
  size: 'small' | 'medium' | 'large';
  position: {
    x: number;
    y: number;
    w: number;
    h: number;
  };
  settings?: Record<string, any>;
}

export type WidgetType =
  | 'price-ticker'
  | 'wallet-summary'
  | 'transaction-history'
  | 'quick-actions'
  | 'market-overview'
  | 'news'
  | 'notifications'
  | 'favorites'
  | 'chart'
  | 'goldChart'
  | 'irtWallet'
  | 'goldWallet'
  | 'portfolioChart'
  | 'recentTransactions'
  | 'quickActions'
  | 'activeOrders'
  | 'rewards'
  | 'walletSummary'
  | 'priceChart';

// Context interface
interface DashboardContextValue {
  widgets: WidgetConfig[];
  addWidget: (widget: Omit<WidgetConfig, 'id' | 'position'>) => void;
  removeWidget: (id: string) => void;
  updateWidgetPosition: (id: string, position: WidgetConfig['position']) => void;
  updateWidgetSettings: (id: string, settings: Record<string, any>) => void;
  resetDashboard: () => void;
}

// Available widget templates
export const WIDGET_TEMPLATES: Record<WidgetType, Omit<WidgetConfig, 'id' | 'position'>> = {
  'price-ticker': {
    type: 'price-ticker',
    title: 'نرخ لحظه‌ای',
    size: 'small',
    settings: {
      currencies: ['XAU', 'USD', 'EUR'],
      refreshInterval: 30, // seconds
    },
  },
  'wallet-summary': {
    type: 'wallet-summary',
    title: 'خلاصه کیف پول',
    size: 'medium',
    settings: {
      showChart: true,
      period: '1w', // 1d, 1w, 1m, 1y
    },
  },
  'transaction-history': {
    type: 'transaction-history',
    title: 'تاریخچه تراکنش‌ها',
    size: 'medium',
    settings: {
      limit: 5,
      showFilters: true,
    },
  },
  'quick-actions': {
    type: 'quick-actions',
    title: 'دسترسی سریع',
    size: 'small',
    settings: {
      actions: ['buy', 'sell', 'deposit', 'withdraw'],
    },
  },
  'market-overview': {
    type: 'market-overview',
    title: 'مرور بازار',
    size: 'large',
    settings: {
      showChart: true,
      period: '1m',
    },
  },
  'news': {
    type: 'news',
    title: 'اخبار',
    size: 'medium',
    settings: {
      categories: ['gold', 'markets', 'economy'],
      limit: 3,
    },
  },
  'notifications': {
    type: 'notifications',
    title: 'اعلان‌ها',
    size: 'small',
    settings: {
      showUnreadOnly: true,
      limit: 5,
    },
  },
  'favorites': {
    type: 'favorites',
    title: 'علاقه‌مندی‌ها',
    size: 'small',
    settings: {
      items: [],
    },
  },
  'chart': {
    type: 'chart',
    title: 'نمودار',
    size: 'large',
    settings: {
      symbol: 'XAU/USD',
      period: '1d',
      indicators: ['ma', 'volume'],
    },
  },
  // New widget types
  'goldChart': {
    type: 'goldChart',
    title: 'روند قیمت طلا',
    size: 'large',
    settings: {
      period: 'day',
    },
  },
  'irtWallet': {
    type: 'irtWallet',
    title: 'موجودی ریالی',
    size: 'small',
    settings: {},
  },
  'goldWallet': {
    type: 'goldWallet',
    title: 'موجودی طلا',
    size: 'small',
    settings: {},
  },
  'portfolioChart': {
    type: 'portfolioChart',
    title: 'ارزش سبد دارایی',
    size: 'medium',
    settings: {
      period: '1m',
    },
  },
  'recentTransactions': {
    type: 'recentTransactions',
    title: 'تراکنش‌های اخیر',
    size: 'medium',
    settings: {
      pageSize: 5,
      showStatus: true,
      showRefresh: true,
    },
  },
  'quickActions': {
    type: 'quickActions',
    title: 'دسترسی سریع',
    size: 'small',
    settings: {
      actions: ['buy', 'sell', 'deposit', 'withdraw'],
    },
  },
  'activeOrders': {
    type: 'activeOrders',
    title: 'سفارشات فعال',
    size: 'medium',
    settings: {},
  },
  'rewards': {
    type: 'rewards',
    title: 'امتیازات',
    size: 'small',
    settings: {},
  },
  'walletSummary': {
    type: 'walletSummary',
    title: 'خلاصه موجودی',
    size: 'medium',
    settings: {},
  },
  'priceChart': {
    type: 'priceChart',
    title: 'نمودار قیمت',
    size: 'large',
    settings: {
      symbol: 'XAU/USD',
      period: '1d',
      indicators: ['ma', 'volume'],
    },
  },
};

// Default dashboard widgets
const DEFAULT_DASHBOARD: WidgetConfig[] = [
  {
    id: 'price-ticker-1',
    ...WIDGET_TEMPLATES['price-ticker'],
    position: { x: 0, y: 0, w: 1, h: 1 },
  },
  {
    id: 'wallet-summary-1',
    ...WIDGET_TEMPLATES['wallet-summary'],
    position: { x: 1, y: 0, w: 2, h: 1 },
  },
  {
    id: 'quick-actions-1',
    ...WIDGET_TEMPLATES['quick-actions'],
    position: { x: 0, y: 1, w: 1, h: 1 },
  },
  {
    id: 'transaction-history-1',
    ...WIDGET_TEMPLATES['transaction-history'],
    position: { x: 1, y: 1, w: 2, h: 2 },
  },
];

// Create context
const DashboardContext = createContext<DashboardContextValue | undefined>(undefined);

// Storage key for persisting dashboard
const STORAGE_KEY = 'melligold-dashboard';

export function DashboardProvider({ children }: { children: React.ReactNode }) {
  const [widgets, setWidgets] = useState<WidgetConfig[]>(DEFAULT_DASHBOARD);

  // Load saved dashboard on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedDashboard = localStorage.getItem(STORAGE_KEY);
      if (savedDashboard) {
        try {
          const parsedDashboard = JSON.parse(savedDashboard);
          setWidgets(parsedDashboard);
        } catch (err) {
          console.error('Failed to parse saved dashboard:', err);
        }
      }
    }
  }, []);

  // Save dashboard whenever it changes
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(widgets));
    }
  }, [widgets]);

  // Add a new widget
  const addWidget = (widgetTemplate: Omit<WidgetConfig, 'id' | 'position'>) => {
    const newWidget: WidgetConfig = {
      id: `${widgetTemplate.type}-${Date.now()}`,
      ...widgetTemplate,
      position: { x: 0, y: 0, w: 1, h: 1 }, // Default position, will be adjusted by grid
    };

    setWidgets((prev) => [...prev, newWidget]);
  };

  // Remove a widget
  const removeWidget = (id: string) => {
    setWidgets((prev) => prev.filter((widget) => widget.id !== id));
  };

  // Update widget position
  const updateWidgetPosition = (id: string, position: WidgetConfig['position']) => {
    setWidgets((prev) =>
      prev.map((widget) =>
        widget.id === id ? { ...widget, position } : widget
      )
    );
  };

  // Update widget settings
  const updateWidgetSettings = (id: string, settings: Record<string, any>) => {
    setWidgets((prev) =>
      prev.map((widget) =>
        widget.id === id
          ? { ...widget, settings: { ...widget.settings, ...settings } }
          : widget
      )
    );
  };

  // Reset to default dashboard
  const resetDashboard = () => {
    setWidgets(DEFAULT_DASHBOARD);
  };

  const value = {
    widgets,
    addWidget,
    removeWidget,
    updateWidgetPosition,
    updateWidgetSettings,
    resetDashboard,
  };

  return (
    <DashboardContext.Provider value={value}>
      {children}
    </DashboardContext.Provider>
  );
}

// Hook for using the dashboard context
export function useDashboard() {
  const context = useContext(DashboardContext);

  if (context === undefined) {
    throw new Error('useDashboard must be used within a DashboardProvider');
  }

  return context;
} 