"use client";

import React, { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, LogIn } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { LiveRegion } from '@/components/ui/AccessibilityUtils';

interface SessionExpiredNotificationProps {
  message?: string;
  redirectPath?: string;
  autoRedirectDelay?: number | null; // null means no auto-redirect
  from?: string;
}

export default function SessionExpiredNotification({
  message = "Your session has expired. Please log in again to continue.",
  redirectPath = '/auth/login',
  autoRedirectDelay = 10, // seconds, null to disable
  from
}: SessionExpiredNotificationProps) {
  const router = useRouter();
  const [countdown, setCountdown] = useState(autoRedirectDelay);
  const [ariaMessage, setAriaMessage] = useState('');
  const loginButtonRef = useRef<HTMLButtonElement>(null);
  
  // Handle the redirect to login
  const handleRedirect = () => {
    const redirectUrl = from 
      ? `${redirectPath}?from=${encodeURIComponent(from)}`
      : redirectPath;
    
    router.push(redirectUrl);
  };
  
  // Auto redirect countdown
  useEffect(() => {
    // Skip if auto-redirect is disabled
    if (autoRedirectDelay === null) return;
    
    // Set initial aria message
    setAriaMessage(`Session expired. Redirecting to login in ${autoRedirectDelay} seconds.`);
    
    // Start countdown
    const intervalId = setInterval(() => {
      setCountdown(prevCount => {
        if (prevCount === null) return null;
        
        const newCount = prevCount - 1;
        
        // Announce countdown updates at specific intervals
        if (newCount === 5 || newCount === 3 || newCount === 1) {
          setAriaMessage(`Redirecting to login in ${newCount} ${newCount === 1 ? 'second' : 'seconds'}.`);
        }
        
        // Redirect when countdown reaches 0
        if (newCount <= 0) {
          clearInterval(intervalId);
          handleRedirect();
          return 0;
        }
        
        return newCount;
      });
    }, 1000);
    
    // Clean up on unmount
    return () => clearInterval(intervalId);
  }, [autoRedirectDelay, redirectPath, from, router]); // Removed handleRedirect from deps as it's defined outside and doesn't change based on these props

  // Effect to focus the login button on mount
  useEffect(() => {
    if (loginButtonRef.current) {
      const timer = setTimeout(() => {
        loginButtonRef.current?.focus();
      }, 100); // Small delay to ensure element is focusable
      return () => clearTimeout(timer);
    }
  }, []);
  
  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 bg-black/50 backdrop-blur-sm p-4">
      <LiveRegion>{ariaMessage}</LiveRegion>
      
      <Card className="max-w-md w-full p-6 shadow-lg">
        <div className="flex items-start gap-4">
          <div className="flex-shrink-0 text-amber-500">
            <AlertCircle size={24} aria-hidden="true" />
          </div>
          
          <div className="flex-1">
            <h2 className="text-lg font-semibold mb-2" id="session-expired-title">
              Session Expired
            </h2>
            
            <p className="text-muted-foreground mb-4">{message}</p>
            
            {autoRedirectDelay !== null && countdown !== null && countdown > 0 && (
              <p className="text-sm text-muted-foreground mb-4">
                Redirecting to login in <span className="font-medium">{countdown}</span> seconds...
              </p>
            )}
            
            <div className="flex justify-end gap-3">
              <Button
                ref={loginButtonRef}
                variant="default" 
                onClick={handleRedirect}
                className="flex items-center gap-2"
              >
                <LogIn size={16} aria-hidden="true" />
                <span>Log In Now</span>
              </Button>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
} 