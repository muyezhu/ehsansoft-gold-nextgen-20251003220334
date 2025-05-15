"use client";

import React, { useEffect, useState } from 'react';

export default function OfflineBanner() {
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    // Set initial state
    setIsOffline(!navigator.onLine);

    // Add event listeners for online/offline status changes
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Clean up event listeners on unmount
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Don't render anything when online
  if (!isOffline) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-amber-500 text-white p-2 text-center z-50 shadow-lg">
      <div className="flex items-center justify-center space-x-2 rtl:space-x-reverse">
        <svg 
          xmlns="http://www.w3.org/2000/svg" 
          className="h-5 w-5" 
          viewBox="0 0 20 20" 
          fill="currentColor"
        >
          <path 
            fillRule="evenodd" 
            d="M2.166 3.5A1.5 1.5 0 0 1 3.48 2.5h13.04a1.5 1.5 0 0 1 1.314 2.25L14.5 10l3.334 5.25a1.5 1.5 0 0 1-1.314 2.25H3.48a1.5 1.5 0 0 1-1.314-2.25L5.5 10 2.166 4.75A1.5 1.5 0 0 1 2.166 3.5zM10 8a1 1 0 0 0-1 1v3a1 1 0 1 0 2 0V9a1 1 0 0 0-1-1zm0 8a1 1 0 1 0 0-2 1 1 0 0 0 0 2z" 
            clipRule="evenodd" 
          />
        </svg>
        <span>
          You are currently offline. Some features may be unavailable.
        </span>
      </div>
    </div>
  );
} 