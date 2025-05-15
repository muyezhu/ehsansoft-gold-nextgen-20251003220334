"use client";

import React, { useState, createContext, useContext, useCallback } from 'react';
import { useSessionMonitor } from '@/lib/hooks/useSessionMonitor';
import SessionExpiredNotification from '@/components/ui/SessionExpiredNotification';
import NetworkErrorBanner from '@/components/ui/NetworkErrorBanner';

interface SessionMonitorContextType {
  isSessionExpired: boolean;
  isNetworkError: boolean;
  retryNetworkConnection: () => void;
}

const SessionMonitorContext = createContext<SessionMonitorContextType>({
  isSessionExpired: false,
  isNetworkError: false,
  retryNetworkConnection: () => {}
});

interface SessionMonitorProviderProps {
  children: React.ReactNode;
  loginPath?: string;
  sessionCheckInterval?: number;
  showSessionExpiredModal?: boolean;
  showNetworkErrorBanner?: boolean;
}

export function SessionMonitorProvider({
  children,
  loginPath = '/auth/login',
  sessionCheckInterval = 60000, // 1 minute
  showSessionExpiredModal = true,
  showNetworkErrorBanner = true
}: SessionMonitorProviderProps) {
  const [showExpiredNotification, setShowExpiredNotification] = useState(false);
  const [showNetworkError, setShowNetworkError] = useState(false);
  const [currentPath, setCurrentPath] = useState('');
  
  // Callback to handle session expiration
  const handleSessionExpired = useCallback(() => {
    if (showSessionExpiredModal) {
      setShowExpiredNotification(true);
      setCurrentPath(window.location.pathname);
    }
  }, [showSessionExpiredModal]);
  
  // Callback to handle network errors
  const handleNetworkError = useCallback(() => {
    if (showNetworkErrorBanner) {
      setShowNetworkError(true);
    }
  }, [showNetworkErrorBanner]);
  
  // Retry connection callback
  const retryNetworkConnection = useCallback(() => {
    // Attempt to refresh API data
    window.location.reload();
  }, []);
  
  // Initialize session monitor hook
  const { isSessionExpired, isOffline } = useSessionMonitor({
    redirectPath: loginPath,
    refreshInterval: sessionCheckInterval,
    onSessionExpired: handleSessionExpired,
    onNetworkError: handleNetworkError
  });
  
  // Context value
  const contextValue = {
    isSessionExpired,
    isNetworkError: isOffline || showNetworkError,
    retryNetworkConnection
  };
  
  return (
    <SessionMonitorContext.Provider value={contextValue}>
      {children}
      
      {/* Session expired notification */}
      {showExpiredNotification && (
        <SessionExpiredNotification 
          redirectPath={loginPath}
          from={currentPath}
        />
      )}
      
      {/* Network error banner */}
      {showNetworkError && (
        <NetworkErrorBanner 
          onRetry={retryNetworkConnection}
          position="top"
        />
      )}
    </SessionMonitorContext.Provider>
  );
}

// Custom hook to use the session monitor context
export function useSessionMonitorContext() {
  const context = useContext(SessionMonitorContext);
  if (context === undefined) {
    throw new Error('useSessionMonitorContext must be used within a SessionMonitorProvider');
  }
  return context;
} 