'use client';

import React from 'react';
import type { ReactNode } from 'react';
import { WebSocketProvider } from '../lib/contexts/websocket';

interface ProvidersProps {
  children: ReactNode;
}

/**
 * Providers wrapper component that wraps the application with all context providers
 */
export function Providers({ children }: ProvidersProps) {
  return (
    <WebSocketProvider>
      {children}
    </WebSocketProvider>
  );
} 