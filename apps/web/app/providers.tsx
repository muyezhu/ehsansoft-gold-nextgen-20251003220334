'use client';

import { ReactNode } from 'react';
import { ThemeProvider } from '@/lib/theme/theme-provider';
import { WebSocketProvider } from '@/lib/contexts/websocket';
import { NotificationProvider } from '@/components/Notification';
import Auth0ProviderWrapper from '@/components/providers/Auth0Provider';
import { ReactQueryProvider } from '@/components/providers/ReactQueryProvider';
import { SessionContextProvider } from "@supabase/auth-helpers-react";
import { createClient } from "@supabase/supabase-js";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { useState } from "react";
import { AuthProvider } from "@/components/providers/AuthProvider";

// Create a client
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || "",
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ""
);

interface ProvidersProps {
  children: ReactNode;
}

export function Providers({ children }: ProvidersProps) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <SessionContextProvider supabaseClient={supabase}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <AuthProvider>
            <Auth0ProviderWrapper>
              <WebSocketProvider>
                <NotificationProvider>
                  {/* Temporarily removed QueryClientProvider until dependency is installed */}
                  {children}
                </NotificationProvider>
              </WebSocketProvider>
            </Auth0ProviderWrapper>
          </AuthProvider>
        </ThemeProvider>
      </SessionContextProvider>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}