'use client';

import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { getAllComponentMetrics, clearComponentMetrics } from '@/lib/monitoring/dev-tools';
import { Button } from './button';
import { Badge } from './badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './tabs';
import { ScrollArea } from './scroll-area';

interface DevMonitorProps {
  initiallyOpen?: boolean;
}

/**
 * DevMonitor Component
 * 
 * A floating development monitor that displays performance metrics, component render information,
 * and other debugging data. Only appears in development mode.
 */
export function DevMonitor({ initiallyOpen = false }: DevMonitorProps) {
  const [isOpen, setIsOpen] = useState(initiallyOpen);
  const [metrics, setMetrics] = useState<ReturnType<typeof getAllComponentMetrics>>({});
  const [memoryUsage, setMemoryUsage] = useState<{ used: string; total: string; percent: string } | null>(null);
  
  // Only render in development mode
  if (process.env.NODE_ENV !== 'development') {
    return null;
  }

  // Update metrics on interval
  useEffect(() => {
    const updateMetrics = () => {
      setMetrics(getAllComponentMetrics());
      
      // Update memory usage if available
      if ((performance as any).memory) {
        const { usedJSHeapSize, totalJSHeapSize, jsHeapSizeLimit } = (performance as any).memory;
        setMemoryUsage({
          used: (usedJSHeapSize / 1048576).toFixed(1),
          total: (totalJSHeapSize / 1048576).toFixed(1),
          percent: ((usedJSHeapSize / jsHeapSizeLimit) * 100).toFixed(1),
        });
      }
    };
    
    updateMetrics();
    const interval = setInterval(updateMetrics, 2000);
    
    return () => clearInterval(interval);
  }, []);
  
  // If closed, show only the toggle button
  if (!isOpen) {
    return (
      <div className="fixed bottom-4 right-4 z-50">
        <Button 
          variant="default"
          size="sm"
          onClick={() => setIsOpen(true)}
          className="rounded-full opacity-70 hover:opacity-100"
        >
          DEV
        </Button>
      </div>
    );
  }
  
  // Sort components by render count (most renders first)
  const sortedComponents = Object.values(metrics).sort((a, b) => b.renders - a.renders);
  
  // Find components with potentially problematic renders
  const potentialIssues = sortedComponents.filter(c => 
    c.renders > 10 || 
    c.maxRenderTime > 50 || 
    c.renderTimestamps.filter(t => Date.now() - t < 5000).length > 5
  );
  
  return (
    <div className="fixed bottom-4 right-4 z-50 w-96 shadow-lg">
      <Card className="border-2 border-amber-500">
        <CardHeader className="flex flex-row items-center justify-between py-2">
          <div>
            <CardTitle className="text-sm">Dev Monitor</CardTitle>
            <CardDescription className="text-xs">Performance metrics</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-7 w-7 p-0" 
              onClick={() => setIsOpen(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Tabs defaultValue="components">
            <TabsList className="w-full rounded-none border-b">
              <TabsTrigger value="components" className="text-xs">
                Components
                {potentialIssues.length > 0 && (
                  <Badge variant="destructive" className="ml-1 px-1 py-0 text-[10px]">
                    {potentialIssues.length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="memory" className="text-xs">
                Memory
              </TabsTrigger>
              <TabsTrigger value="performance" className="text-xs">
                Performance
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="components" className="m-0">
              <div className="flex items-center justify-between border-b px-4 py-2">
                <div className="text-xs font-medium">
                  {sortedComponents.length} Components Tracked
                </div>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-6 text-xs" 
                  onClick={() => clearComponentMetrics()}
                >
                  Clear
                </Button>
              </div>
              
              <ScrollArea className="h-64">
                <div className="divide-y">
                  {sortedComponents.map((component) => {
                    const isProblematic = 
                      component.renders > 10 || 
                      component.maxRenderTime > 50 ||
                      component.renderTimestamps.filter(t => Date.now() - t < 5000).length > 5;
                    
                    return (
                      <div 
                        key={component.componentName}
                        className={`px-4 py-2 text-xs ${isProblematic ? 'bg-red-50 dark:bg-red-950/20' : ''}`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="font-medium">{component.componentName}</div>
                          <Badge variant={isProblematic ? 'destructive' : 'secondary'} className="px-1 py-0 text-[10px]">
                            {component.renders} renders
                          </Badge>
                        </div>
                        
                        <div className="mt-1 grid grid-cols-3 gap-1 text-[10px] text-muted-foreground">
                          <div>Last: {component.lastRenderTime.toFixed(1)}ms</div>
                          <div>Avg: {(component.totalRenderTime / component.renders).toFixed(1)}ms</div>
                          <div>Max: {component.maxRenderTime.toFixed(1)}ms</div>
                        </div>
                        
                        {isProblematic && (
                          <div className="mt-1 text-[10px] text-red-500">
                            {component.renders > 10 && "High render count. "}
                            {component.maxRenderTime > 50 && "Slow renders. "}
                            {component.renderTimestamps.filter(t => Date.now() - t < 5000).length > 5 && 
                              "Frequent re-renders."}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
            </TabsContent>
            
            <TabsContent value="memory" className="m-0 p-4">
              {memoryUsage ? (
                <div className="space-y-4">
                  <div>
                    <div className="mb-1 text-xs font-medium">Memory Usage</div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                      <div 
                        className={`h-full ${
                          parseFloat(memoryUsage.percent) > 80 
                            ? 'bg-red-500' 
                            : parseFloat(memoryUsage.percent) > 60 
                              ? 'bg-yellow-500' 
                              : 'bg-green-500'
                        }`}
                        style={{ width: `${memoryUsage.percent}%` }}
                      />
                    </div>
                    <div className="mt-1 text-xs">
                      {memoryUsage.used} MB / {memoryUsage.total} MB ({memoryUsage.percent}%)
                    </div>
                  </div>
                  
                  <div className="rounded-md bg-gray-100 p-2 dark:bg-gray-800">
                    <div className="text-xs font-medium">Potential Memory Issues</div>
                    <ul className="mt-1 list-inside list-disc text-xs text-muted-foreground">
                      <li>Large component re-render counts</li>
                      <li>Unclosed subscriptions</li>
                      <li>Detached DOM elements</li>
                      <li>Large caches</li>
                    </ul>
                  </div>
                </div>
              ) : (
                <div className="text-sm text-muted-foreground">
                  Memory metrics not available in this browser.
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="performance" className="m-0 p-4">
              <div className="space-y-4">
                <div>
                  <div className="mb-1 text-xs font-medium">
                    Performance Tips
                  </div>
                  <ul className="list-inside list-disc text-xs text-muted-foreground">
                    <li>Use React.memo() for expensive components</li>
                    <li>Avoid anonymous functions in render</li>
                    <li>Use useCallback() for handler functions</li>
                    <li>Check for unnecessary re-renders</li>
                    <li>Use dynamic imports for large components</li>
                  </ul>
                </div>
                
                <div className="rounded-md bg-gray-100 p-2 dark:bg-gray-800">
                  <div className="text-xs font-medium">Detected Issues</div>
                  <div className="mt-1 text-xs">
                    {potentialIssues.length > 0 ? (
                      <div className="text-amber-600 dark:text-amber-400">
                        {potentialIssues.length} component(s) with potential performance issues
                      </div>
                    ) : (
                      <div className="text-green-600 dark:text-green-400">
                        No major issues detected
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}

/**
 * DevMonitorWrapper - Wrap your app with this in development
 */
export function DevMonitorWrapper({ children }: { children: React.ReactNode }) {
  // Only add the monitor in development
  if (process.env.NODE_ENV !== 'development') {
    return <>{children}</>;
  }
  
  return (
    <>
      {children}
      <DevMonitor />
    </>
  );
} 