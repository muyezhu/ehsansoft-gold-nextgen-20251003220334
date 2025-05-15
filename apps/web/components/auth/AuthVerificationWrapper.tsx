'use client';

import { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import VerificationCheck from './VerificationCheck';

// List of paths that should be excluded from verification checks
const EXCLUDED_PATHS = [
  '/api/',
  '/account/verify-email',
  '/account/login',
  '/account/signup',
  '/auth/',
  '/_next/',
];

interface AuthVerificationWrapperProps {
  children: ReactNode;
}

/**
 * Wrapper component that adds email verification checks
 * to the application, except for excluded paths
 */
export default function AuthVerificationWrapper({ children }: AuthVerificationWrapperProps) {
  const pathname = usePathname();
  
  // Check if the current path should be excluded
  const isExcluded = EXCLUDED_PATHS.some(path => pathname?.startsWith(path));
  
  // If path is excluded, don't add verification check
  if (isExcluded) {
    return <>{children}</>;
  }
  
  // Otherwise, add verification check
  return (
    <VerificationCheck>
      {children}
    </VerificationCheck>
  );
} 