"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';

// Widget definitions
export interface WidgetConfig {
  id: string;
  type: string;
  title: string;
  settings?: Record<string, any>;
}

interface DashboardContextType {
  widgets: WidgetConfig[];
  layouts: Record<string, any>;
  isEditing: boolean;
  addWidget: (widgetType: string, title: string) => void;
  removeWidget: (id: string) => void;
  updateWidgetSettings: (id: string, settings: Record<string, any>) => void;
  setLayouts: (newLayouts: Record<string, any>) => void;
  saveLayoutToServer: () => Promise<void>;
  resetDashboard: () => void;
  setIsEditing: (isEditing: boolean) => void;
}

const DashboardContext = createContext<DashboardContextType | undefined>(undefined);

interface DashboardProviderProps {
  children: React.ReactNode;
  initialWidgets: WidgetConfig[];
  initialLayouts: Record<string, any>;
  defaultWidgets: WidgetConfig[];
  defaultLayouts: Record<string, any>;
  saveEndpoint: string;
}

const generateUUID = () => {
  // Simple UUID generator
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

export function DashboardProvider({
  children,
  initialWidgets = [],
  initialLayouts = {},
  defaultWidgets = [],
  defaultLayouts = {},
  saveEndpoint,
}: DashboardProviderProps) {
  const [widgets, setWidgets] = useState<WidgetConfig[]>(initialWidgets);
  const [layouts, setLayouts] = useState<Record<string, any>>(initialLayouts);
  const [isEditing, setIsEditing] = useState(false);

  // Load initial widgets and layouts from localStorage on mount if available
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const savedWidgets = localStorage.getItem('dashboardWidgets');
        const savedLayouts = localStorage.getItem('dashboardLayouts');
        
        if (savedWidgets) {
          setWidgets(JSON.parse(savedWidgets));
        } else if (initialWidgets.length > 0) {
          setWidgets(initialWidgets);
        }
        
        if (savedLayouts) {
          setLayouts(JSON.parse(savedLayouts));
        } else if (Object.keys(initialLayouts).length > 0) {
          setLayouts(initialLayouts);
        }
      } catch (error) {
        console.error('Error loading dashboard state from localStorage:', error);
      }
    }
  }, [initialWidgets, initialLayouts]);

  // Save widgets and layouts to localStorage when they change
  useEffect(() => {
    if (typeof window !== 'undefined' && widgets.length > 0) {
      localStorage.setItem('dashboardWidgets', JSON.stringify(widgets));
    }
  }, [widgets]);

  useEffect(() => {
    if (typeof window !== 'undefined' && Object.keys(layouts).length > 0) {
      localStorage.setItem('dashboardLayouts', JSON.stringify(layouts));
    }
  }, [layouts]);

  const addWidget = (widgetType: string, title: string) => {
    const newWidget: WidgetConfig = {
      id: generateUUID(),
      type: widgetType,
      title: title,
      settings: {}
    };
    
    setWidgets(prevWidgets => [...prevWidgets, newWidget]);
  };

  const removeWidget = (id: string) => {
    setWidgets(prevWidgets => prevWidgets.filter(widget => widget.id !== id));
    
    // Also remove from layouts
    setLayouts(prevLayouts => {
      const newLayouts = { ...prevLayouts };
      
      Object.keys(newLayouts).forEach(breakpoint => {
        newLayouts[breakpoint] = newLayouts[breakpoint].filter(
          (item: any) => item.i !== id
        );
      });
      
      return newLayouts;
    });
  };

  const updateWidgetSettings = (id: string, settings: Record<string, any>) => {
    setWidgets(prevWidgets => 
      prevWidgets.map(widget => 
        widget.id === id 
          ? { ...widget, settings: { ...widget.settings, ...settings } }
          : widget
      )
    );
  };

  const saveLayoutToServer = async () => {
    try {
      const response = await fetch(saveEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          widgets,
          layouts
        }),
      });
      
      if (!response.ok) {
        throw new Error(`Server responded with ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('Error saving dashboard layout to server:', error);
      throw error;
    }
  };

  const resetDashboard = () => {
    setWidgets(defaultWidgets);
    setLayouts(defaultLayouts);
    localStorage.removeItem('dashboardWidgets');
    localStorage.removeItem('dashboardLayouts');
  };

  const value = {
    widgets,
    layouts,
    isEditing,
    addWidget,
    removeWidget,
    updateWidgetSettings,
    setLayouts,
    saveLayoutToServer,
    resetDashboard,
    setIsEditing,
  };

  return (
    <DashboardContext.Provider value={value}>
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard() {
  const context = useContext(DashboardContext);
  if (context === undefined) {
    throw new Error('useDashboard must be used within a DashboardProvider');
  }
  return context;
} 