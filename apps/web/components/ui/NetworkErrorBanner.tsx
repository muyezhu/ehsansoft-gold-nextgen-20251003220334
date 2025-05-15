"use client";

import { useState, useEffect } from 'react';
import { WifiOff, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LiveRegion } from '@/components/ui/AccessibilityUtils';

interface NetworkErrorBannerProps {
  message?: string;
  onRetry?: () => void;
  showAfterMs?: number;
  position?: 'top' | 'bottom';
}

export default function NetworkErrorBanner({
  message = "Unable to connect to the server. Please check your internet connection.",
  onRetry,
  showAfterMs = 3000, // Only show after 3 seconds of network issues to avoid flickering
  position = 'top'
}: NetworkErrorBannerProps) {
  const [visible, setVisible] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [retryCount, setRetryCount] = useState(0);
  const [showDelayElapsed, setShowDelayElapsed] = useState(false);
  
  // Positioning classes
  const positionClasses = {
    top: "top-0 left-0 right-0 border-b",
    bottom: "bottom-0 left-0 right-0 border-t"
  };
  
  // Handle online/offline status
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setVisible(false);
      setShowDelayElapsed(false);
    };
    
    const handleOffline = () => {
      setIsOnline(false);
      // Start timer to show banner if offline persists
      const timer = setTimeout(() => {
        if (!navigator.onLine) {
          setShowDelayElapsed(true);
          setVisible(true);
        }
      }, showAfterMs);
      
      return () => clearTimeout(timer);
    };
    
    // Set initial state
    setIsOnline(navigator.onLine);
    setVisible(!navigator.onLine && showDelayElapsed);
    
    // Add event listeners
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [showAfterMs, showDelayElapsed]);
  
  // Handle manual retry
  const handleRetry = () => {
    setRetryCount(prev => prev + 1);
    
    if (onRetry) {
      onRetry();
    } else {
      // Default retry behavior - reload current API data
      window.location.reload();
    }
  };
  
  // Don't render if network is online or delay hasn't elapsed
  if (isOnline || !visible) {
    return null;
  }
  
  return (
    <div 
      role="alert"
      className={`fixed ${positionClasses[position]} bg-destructive/10 backdrop-blur-sm text-foreground p-3 shadow-md z-50 transition-all duration-300 ease-in-out`}
    >
      <LiveRegion>Network error. Unable to connect to the server.</LiveRegion>
      
      <div className="container mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2">
          <WifiOff className="h-5 w-5 text-destructive" aria-hidden="true" />
          <span className="text-sm font-medium">{message}</span>
        </div>
        
        <Button 
          size="sm" 
          variant="outline" 
          onClick={handleRetry}
          className="bg-background/80 flex items-center gap-1.5"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Retry</span>
        </Button>
      </div>
    </div>
  );
} 