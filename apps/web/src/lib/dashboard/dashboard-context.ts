'use client';

import React, { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';

export interface WidgetConfig {
  id: string;
  type: string;
  title: string;
  size: 'small' | 'medium' | 'large';
  position: number;
  settings?: Record<string, any>;
}

export interface DashboardContextType {
  widgets: WidgetConfig[];
  addWidget: (widget: Omit<WidgetConfig, 'id' | 'position'>) => void;
  removeWidget: (id: string) => void;
  updateWidget: (id: string, config: Partial<WidgetConfig>) => void;
  reorderWidgets: (startIndex: number, endIndex: number) => void;
}

const DashboardContext = createContext<DashboardContextType | undefined>(undefined);

export function useDashboard() {
  const context = useContext(DashboardContext);
  if (context === undefined) {
    throw new Error('useDashboard must be used within a DashboardProvider');
  }
  return context;
}

interface DashboardProviderProps {
  children: ReactNode;
  initialWidgets?: WidgetConfig[];
}

// Default widgets for initial dashboard setup
export const DEFAULT_WIDGETS: WidgetConfig[] = [
  {
    id: 'widget-1',
    type: 'wallet-summary',
    title: 'Wallet Summary',
    size: 'medium',
    position: 0,
  },
  {
    id: 'widget-2',
    type: 'price-chart',
    title: 'Gold Price',
    size: 'large',
    position: 1,
    settings: {
      timeframe: '1d',
      indicators: ['sma']
    }
  },
  {
    id: 'widget-3',
    type: 'recent-transactions',
    title: 'Recent Transactions',
    size: 'medium',
    position: 2,
  },
  {
    id: 'widget-4',
    type: 'market-news',
    title: 'Market News',
    size: 'medium',
    position: 3,
  }
];

export function DashboardProvider({ 
  children, 
  initialWidgets = DEFAULT_WIDGETS 
}: DashboardProviderProps) {
  const [widgets, setWidgets] = useState<WidgetConfig[]>(initialWidgets);

  const addWidget = (widget: Omit<WidgetConfig, 'id' | 'position'>) => {
    setWidgets(prev => [
      ...prev,
      {
        ...widget,
        id: `widget-${Date.now()}`,
        position: prev.length,
      },
    ]);
  };

  const removeWidget = (id: string) => {
    setWidgets(prev => {
      const filtered = prev.filter(w => w.id !== id);
      return filtered.map((w, index) => ({
        ...w,
        position: index,
      }));
    });
  };

  const updateWidget = (id: string, config: Partial<WidgetConfig>) => {
    setWidgets(prev => 
      prev.map(w => (w.id === id ? { ...w, ...config } : w))
    );
  };

  const reorderWidgets = (startIndex: number, endIndex: number) => {
    setWidgets(prev => {
      const result = Array.from(prev);
      const [removed] = result.splice(startIndex, 1);
      result.splice(endIndex, 0, removed);
      
      return result.map((widget, index) => ({
        ...widget,
        position: index,
      }));
    });
  };

  return (
    <DashboardContext.Provider
      value={{
        widgets,
        addWidget,
        removeWidget,
        updateWidget,
        reorderWidgets,
      }}
    >
      {children}
    </DashboardContext.Provider>
  );
} 