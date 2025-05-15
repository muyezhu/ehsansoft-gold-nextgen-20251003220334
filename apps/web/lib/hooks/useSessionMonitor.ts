"use client";

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import axios, { AxiosError } from 'axios';

interface SessionMonitorOptions {
  redirectPath?: string;
  refreshInterval?: number;
  onSessionExpired?: () => void;
  onNetworkError?: () => void;
}

/**
 * Hook to monitor session status and network connectivity
 * Detects session expiration and network issues
 */
export function useSessionMonitor({
  redirectPath = '/auth/login',
  refreshInterval = 60000, // Check every minute
  onSessionExpired,
  onNetworkError
}: SessionMonitorOptions = {}) {
  const router = useRouter();
  const [isSessionExpired, setIsSessionExpired] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [lastActivity, setLastActivity] = useState(Date.now());

  // Update lastActivity timestamp on user interaction
  const updateActivity = useCallback(() => {
    setLastActivity(Date.now());
  }, []);

  // Check if session is valid
  const checkSession = useCallback(async () => {
    try {
      // Only check if we're online
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setIsOffline(true);
        return;
      }

      setIsOffline(false);
      
      // Call a lightweight API endpoint to verify session
      await api.get('/auth/validate-session', {
        timeout: 5000, // Short timeout for quick validation
      });
      
      // Session is valid
      setIsSessionExpired(false);
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const axiosError = error as AxiosError;
        
        // Check if error is due to network issues
        if (!axiosError.response) {
          setIsOffline(true);
          if (onNetworkError) onNetworkError();
          return;
        }
        
        // Check for 401 Unauthorized (expired session)
        if (axiosError.response?.status === 401) {
          setIsSessionExpired(true);
          if (onSessionExpired) onSessionExpired();
          
          // Redirect to login page
          localStorage.setItem('redirectAfterLogin', window.location.pathname);
          router.push(`${redirectPath}?expired=true&from=${encodeURIComponent(window.location.pathname)}`);
        }
      }
    }
  }, [redirectPath, router, onSessionExpired, onNetworkError]);

  // Set up event listeners for user activity
  useEffect(() => {
    // Track user activity
    const events = ['mousedown', 'keydown', 'touchstart', 'scroll'];
    
    events.forEach(event => {
      window.addEventListener(event, updateActivity);
    });
    
    // Check online/offline status
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    // Initial check
    setIsOffline(!navigator.onLine);
    
    return () => {
      events.forEach(event => {
        window.removeEventListener(event, updateActivity);
      });
      
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [updateActivity]);

  // Set up periodic session checks
  useEffect(() => {
    // Initial check
    checkSession();
    
    // Set interval for periodic checks
    const intervalId = setInterval(() => {
      // Only check if there was activity in the last 30 minutes
      const inactiveTime = Date.now() - lastActivity;
      const maxInactiveTime = 30 * 60 * 1000; // 30 minutes
      
      if (inactiveTime < maxInactiveTime) {
        checkSession();
      }
    }, refreshInterval);
    
    return () => clearInterval(intervalId);
  }, [checkSession, refreshInterval, lastActivity]);

  // Add interceptor to detect session expiration from any API request
  useEffect(() => {
    // Add response interceptor
    const interceptorId = api.interceptors.response.use(
      response => response,
      error => {
        // Check if error is due to network issues
        if (!error.response) {
          setIsOffline(true);
          if (onNetworkError) onNetworkError();
        }
        
        // Check for 401 Unauthorized (expired session)
        if (error.response?.status === 401) {
          // Only handle session expiration once
          if (!isSessionExpired) {
            setIsSessionExpired(true);
            if (onSessionExpired) onSessionExpired();
            
            // Redirect to login page
            localStorage.setItem('redirectAfterLogin', window.location.pathname);
            router.push(`${redirectPath}?expired=true&from=${encodeURIComponent(window.location.pathname)}`);
          }
        }
        
        return Promise.reject(error);
      }
    );
    
    // Clean up interceptor on unmount
    return () => {
      api.interceptors.response.eject(interceptorId);
    };
  }, [redirectPath, router, isSessionExpired, onSessionExpired, onNetworkError]);

  return {
    isSessionExpired,
    isOffline,
    checkSession,
    updateActivity
  };
} 