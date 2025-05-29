"use client";

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth0 } from '@/hooks/useAuth0';
import { Button } from '@/components/ui/button';
import { useEffect, useState } from 'react';
import { AlertTriangle, ArrowLeft, LogOut } from 'lucide-react';

/**
 * Unauthorized page component shown when a user tries to access a page they don't have permission for
 */
export default function UnauthorizedPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading, logout, user } = useAuth0();
  const [referrer, setReferrer] = useState<string>('');
  
  // Get the referrer URL
  useEffect(() => {
    // Check if we have a referrer (the page they were trying to access)
    const ref = typeof document !== 'undefined' ? document.referrer : '';
    if (ref && !ref.includes('/unauthorized') && !ref.includes('/api/auth')) {
      setReferrer(ref);
    }
  }, []);
  
  // Handle going back
  const handleBack = () => {
    if (referrer) {
      window.location.href = referrer;
    } else {
      router.push('/');
    }
  };
  
  // Handle logout
  const handleLogout = () => {
    logout({ returnTo: window.location.origin });
  };
  
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4 text-center">
      <div className="w-full max-w-md space-y-6 rounded-lg border border-border bg-card p-8 shadow-lg">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-warning/10">
          <AlertTriangle className="h-8 w-8 text-warning" />
        </div>
        
        <h1 className="text-2xl font-bold tracking-tight">Access Denied</h1>
        
        <p className="text-muted-foreground">
          {isAuthenticated 
            ? "You don't have permission to access this page. Please contact your administrator if you believe this is a mistake."
            : "You need to sign in to access this page."}
        </p>
        
        <div className="flex flex-col gap-3 pt-4 sm:flex-row">
          <Button
            variant="outline"
            className="flex-1 gap-2"
            onClick={handleBack}
          >
            <ArrowLeft className="h-4 w-4" />
            Go Back
          </Button>
          
          {isAuthenticated ? (
            <Button 
              variant="destructive" 
              className="flex-1 gap-2"
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </Button>
          ) : (
            <Button 
              variant="default" 
              className="flex-1"
              asChild
            >
              <Link href="/api/auth/login">Sign In</Link>
            </Button>
          )}
        </div>
        
        {isAuthenticated && user && (
          <div className="mt-6 rounded-md bg-muted p-4 text-left text-sm">
            <p className="font-medium">Current User:</p>
            <p className="text-muted-foreground">{user.email}</p>
            {user.roles && (
              <p className="mt-2 font-medium">
                Roles: <span className="text-muted-foreground">{Array.isArray(user.roles) ? user.roles.join(', ') : 'None'}</span>
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
} 