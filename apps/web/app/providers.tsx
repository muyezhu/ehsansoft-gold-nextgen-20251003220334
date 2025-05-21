'use client';

import { ThemeProvider } from '@/lib/theme/theme-provider';
import { WebSocketProvider } from '@/lib/contexts/websocket';
import { NotificationProvider } from '@/components/Notification';
import Auth0ProviderWrapper from '@/components/providers/Auth0Provider';

// React Query is commented out until the dependency is properly installed
// import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// const queryClient = new QueryClient({
//   defaultOptions: {
//     queries: {
//       staleTime: 60 * 1000, // 1 minute
//       refetchOnWindowFocus: true,
//       retry: 1,
//     },
//   },
// });

interface ProvidersProps {
  children: React.ReactNode;
}

export function Providers({ children }: ProvidersProps) {
  return (
    <ThemeProvider defaultTheme="system" storageKey="melligold-theme">
      <Auth0ProviderWrapper>
        <WebSocketProvider>
          <NotificationProvider>
            {/* Temporarily removed QueryClientProvider until dependency is installed */}
            {children}
          </NotificationProvider>
        </WebSocketProvider>
      </Auth0ProviderWrapper>
    </ThemeProvider>
  );
}