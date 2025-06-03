'use client';
import React, { createContext, useContext, useState, useEffect, useCallback, useRef, PropsWithChildren } from 'react';
import { useSession, signOut } from 'next-auth/react';
import SessionWarningModal from '@/components/modals/SessionWarningModal'; // Adjust path if needed

// Configuration
const IDLE_TIMEOUT_MINUTES = parseFloat(process.env.NEXT_PUBLIC_IDLE_TIMEOUT_MINUTES || "28");
const WARNING_DURATION_SECONDS = parseInt(process.env.NEXT_PUBLIC_WARNING_DURATION_SECONDS || "120");

const activityEvents: (keyof WindowEventMap)[] = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart', 'keypress'];

interface SessionTimeoutContextType {
  extendSession: () => void; // Method to manually extend/reset timer from other parts of app if needed
}
const SessionTimeoutContext = createContext<SessionTimeoutContextType | undefined>(undefined);

export const useSessionTimeout = () => {
  const context = useContext(SessionTimeoutContext);
  if (!context) {
    // This error can be annoying if provider is not at the very root.
    // console.warn('useSessionTimeout must be used within a SessionTimeoutProvider');
    // return { extendSession: () => {} }; // Return a no-op function if not critical
    throw new Error('useSessionTimeout must be used within a SessionTimeoutProvider');
  }
  return context;
};

export default function SessionTimeoutProvider({ children }: PropsWithChildren<{}>) {
  const { data: session, status } = useSession();
  const [showWarningModal, setShowWarningModal] = useState(false);

  const idleTimerRef = useRef<NodeJS.Timeout | null>(null);
  const warningTimerRef = useRef<NodeJS.Timeout | null>(null); // Separate timer for warning duration
  const lastActivityTimeRef = useRef<number>(Date.now());

  const logoutUserLogic = useCallback(() => {
    clearTimeout(idleTimerRef.current!);
    clearTimeout(warningTimerRef.current!);
    setShowWarningModal(false);
    signOut({ callbackUrl: '/login?reason=sessionExpired' }); // Use /login, assuming /auth/signin is an alias or specific flow
  }, []);

  const clearAllTimers = useCallback(() => {
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    if (warningTimerRef.current) clearTimeout(warningTimerRef.current);
  }, []);

  const startWarningTimer = useCallback(() => {
    clearTimeout(warningTimerRef.current!);
    warningTimerRef.current = setTimeout(logoutUserLogic, WARNING_DURATION_SECONDS * 1000);
  }, [logoutUserLogic]);

  const startMainIdleTimer = useCallback(() => {
    clearAllTimers(); // Clear both timers
    idleTimerRef.current = setTimeout(() => {
      setShowWarningModal(true);
      startWarningTimer(); // Start the warning countdown when modal is shown
    }, IDLE_TIMEOUT_MINUTES * 60 * 1000);
  }, [clearAllTimers, startWarningTimer]);

  const handleUserActivity = useCallback(() => {
    lastActivityTimeRef.current = Date.now();
    // If warning is shown, activity means user wants to extend.
    if (showWarningModal) {
      setShowWarningModal(false);
      clearTimeout(warningTimerRef.current!);
    }
    // Always restart the main idle timer on any activity
    startMainIdleTimer();
  }, [showWarningModal, startMainIdleTimer]);

  const extendSessionLogic = useCallback(() => {
    // This is called when user clicks "Stay Logged In" on the modal
    setShowWarningModal(false);
    clearTimeout(warningTimerRef.current!); // Stop the warning timer that would log out
    handleUserActivity(); // Treat extend as an activity, resets main idle timer
  }, [handleUserActivity]);

  useEffect(() => {
    if (status === 'authenticated') {
      lastActivityTimeRef.current = Date.now();
      startMainIdleTimer();
      activityEvents.forEach(event => window.addEventListener(event, handleUserActivity, { capture: true, passive: true }));

      // Check periodically if activity happened in another tab (not perfectly reliable)
      const visibilityCheckInterval = setInterval(() => {
        if (document.visibilityState === 'visible' && Date.now() - lastActivityTimeRef.current > 2 * 60 * 1000) { // 2 min check
            // If no activity for a while but tab became visible, treat as activity
            // This is a heuristic to catch cases where user returns to tab after long idle
            // handleUserActivity();
        }
      }, 2 * 60 * 1000);

      return () => {
        clearAllTimers();
        activityEvents.forEach(event => window.removeEventListener(event, handleUserActivity, { capture: true }));
        clearInterval(visibilityCheckInterval);
      };
    } else { // Not authenticated or loading
      clearAllTimers();
      setShowWarningModal(false);
      activityEvents.forEach(event => window.removeEventListener(event, handleUserActivity, { capture: true }));
    }
  }, [status, startMainIdleTimer, handleUserActivity, clearAllTimers]);

  return (
    <SessionTimeoutContext.Provider value={{ extendSession: extendSessionLogic }}>
      {children}
      <SessionWarningModal
        isOpen={showWarningModal}
        onExtend={extendSessionLogic}
        onLogout={logoutUserLogic}
        warningDurationSeconds={WARNING_DURATION_SECONDS}
      />
    </SessionTimeoutContext.Provider>
  );
}
