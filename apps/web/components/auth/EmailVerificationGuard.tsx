'use client';

import { ReactNode, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth0 } from '@/hooks/useAuth0';
import { Loader2, Mail } from 'lucide-react';

interface EmailVerificationGuardProps {
  children: ReactNode;
  fallbackUrl?: string;
}

/**
 * Email verification guard component
 * Ensures users have a verified email before accessing protected content
 */
export function EmailVerificationGuard({
  children,
  fallbackUrl = '/verify-email',
}: EmailVerificationGuardProps) {
  const { isLoading, isAuthenticated, user } = useAuth0();
  const router = useRouter();

  useEffect(() => {
    // Skip if still loading
    if (isLoading) return;

    // If not authenticated, user will be redirected by other guards
    if (!isAuthenticated) return;

    // Check if email is verified
    const isEmailVerified = user?.email_verified === true;
    
    if (!isEmailVerified) {
      console.log('Email not verified, redirecting to verification page');
      router.replace(fallbackUrl);
    }
  }, [isLoading, isAuthenticated, user, router, fallbackUrl]);

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // If not authenticated or email not verified,
  // the useEffect will handle redirection
  if (!isAuthenticated || user?.email_verified !== true) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4 bg-gray-100">
        <Mail className="h-16 w-16 text-amber-500" />
        <h1 className="text-2xl font-bold text-gray-800">Email Verification Required</h1>
        <p className="text-center text-gray-600">
          Please verify your email address before accessing this page.
          <br />
          Check your inbox for a verification link.
        </p>
        <button 
          onClick={() => router.replace('/dashboard')}
          className="mt-4 rounded-md bg-primary px-4 py-2 text-white hover:bg-primary/90"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  return <>{children}</>;
} 