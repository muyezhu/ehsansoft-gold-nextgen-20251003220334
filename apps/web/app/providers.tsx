'use client';

import { ReactNode, useEffect } from 'react';
import { ThemeProvider } from '@/lib/theme/theme-provider';
import { WebSocketProvider } from '@/lib/contexts/websocket';
import { NotificationProvider } from '@/components/Notification';
import { ReactQueryProvider } from '@/components/providers/ReactQueryProvider';
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { useState } from "react";
import { AuthProvider } from "@/components/providers/AuthProvider";
import SessionTimeoutProvider from '@/contexts/SessionTimeoutProvider'; // Import SessionTimeoutProvider
import { initPerformanceMonitoring } from '@/lib/monitoring/performance';
import { initDevTools, exposeDevTools } from '@/lib/utils/dev-tools';
import { AccessibilityTester } from '@/components/a11y/AccessibilityTester';
import { LiveAnnouncer } from '@/components/a11y/live-announcer';
import { preloadCriticalFonts, lazyLoadAdditionalFonts } from '@/lib/utils/font-loader';

interface ProvidersProps {
  children: ReactNode;
}

export function Providers({ children }: ProvidersProps) {
  const [queryClient] = useState(() => new QueryClient());
  const isDevelopment = process.env.NODE_ENV === 'development';

  // Initialize monitoring, font loading, and dev tools
  useEffect(() => {
    // Initialize performance monitoring
    initPerformanceMonitoring();
    
    // Optimize font loading
    preloadCriticalFonts();
    
    // After main content is loaded, load additional fonts
    if (typeof window !== 'undefined') {
      if ('requestIdleCallback' in window) {
        (window as any).requestIdleCallback(() => {
          lazyLoadAdditionalFonts();
        });
      } else {
        setTimeout(() => {
          lazyLoadAdditionalFonts();
        }, 1000);
      }
    }
    
    // Initialize dev tools in development
    if (isDevelopment) {
      initDevTools();
      exposeDevTools();
    }
  }, [isDevelopment]);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="light" storageKey="melligold-theme">
        <LiveAnnouncer>
          <AuthProvider>
            <SessionTimeoutProvider> {/* Wrap content inside AuthProvider */}
              <NotificationProvider>
                <WebSocketProvider
                  url={process.env.NEXT_PUBLIC_WEBSOCKET_URL || 'wss://api.melligold.ir/ws'}
                  options={{
                    reconnectAttempts: 10,
                    reconnectInterval: 3000,
                    shouldReconnect: true,
                  }}
                >
                  {children}

                  {/* Accessibility tester in development mode */}
                  {isDevelopment && <AccessibilityTester />}
                </WebSocketProvider>
              </NotificationProvider>
            </SessionTimeoutProvider>
          </AuthProvider>
        </LiveAnnouncer>
      </ThemeProvider>
      {isDevelopment && <ReactQueryDevtools />}
    </QueryClientProvider>
  );
}