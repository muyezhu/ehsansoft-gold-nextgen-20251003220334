"use client";

import React, { useState, useCallback } from 'react';
import { useDashboard, WidgetConfig } from '@/lib/dashboard/dashboard-context';
import { Widget } from './Widget';
import { DashboardTour } from './DashboardTour';
import { Plus, Settings, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from '@/components/ui/use-toast';
import dynamic from 'next/dynamic';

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

interface DashboardGridProps {
  className?: string;
}

export function DashboardGrid({ className = '' }: DashboardGridProps) {
  const { widgets, updateWidgetPosition, removeWidget, resetDashboard } = useDashboard();
  const [isEditing, setIsEditing] = useState(false);
  const [isAddingWidget, setIsAddingWidget] = useState(false);
  const [showFirstTimeHelp, setShowFirstTimeHelp] = useState(widgets.length === 0);

  // Handle layout change from grid
  const handleLayoutChange = useCallback((layout: any[]) => {
    if (!isEditing) return;

    // Update positions based on the new layout
    layout.forEach((item) => {
      const { i, x, y, w, h } = item;
      updateWidgetPosition(i, { x, y, w, h });
    });
  }, [isEditing, updateWidgetPosition]);

  // Generate layout from widgets
  const generateLayout = useCallback(() => {
    return widgets.map((widget) => ({
      i: widget.id,
      x: widget.position.x,
      y: widget.position.y,
      w: widget.position.w,
      h: widget.position.h,
      minW: 1,
      maxW: 3,
      minH: 1,
      maxH: 3,
      resizeHandles: ['se'] as Array<'s' | 'e' | 'se'>,
    }));
  }, [widgets]);

  const handleResetDashboard = () => {
    if (confirm('Are you sure you want to reset your dashboard to the default configuration? This action cannot be undone.')) {
      resetDashboard();
      toast({
        title: 'Dashboard Reset',
        description: 'Your dashboard has been reset to the default configuration.',
      });
    }
  };
  
  const handleTourComplete = () => {
    console.log('Tour completed');
  };
  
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
              onClick={handleResetDashboard}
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
            <ReactGridLayout
              className="layout"
              layouts={{ lg: generateLayout() }}
              breakpoints={{ lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 }}
              cols={{ lg: 3, md: 3, sm: 2, xs: 1, xxs: 1 }}
              rowHeight={200}
              margin={[16, 16]}
              containerPadding={[16, 16]}
              isDraggable={isEditing}
              isResizable={isEditing}
              onLayoutChange={handleLayoutChange}
              resizeHandle={<ResizeHandle />}
              draggableHandle=".bg-muted" // Makes only the widget header draggable
              useCSSTransforms={true}
              compactType="vertical"
              preventCollision={false}
            >
              {widgets.map((widget) => (
                <div key={widget.id} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-hidden">
                  <Widget
                    widget={widget}
                    isEditing={isEditing}
                    onRemove={() => removeWidget(widget.id)}
                  />
                </div>
              ))}
            </ReactGridLayout>
          </>
        )}
      </div>
      
      {/* Dashboard Tour */}
      <DashboardTour onComplete={handleTourComplete} />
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