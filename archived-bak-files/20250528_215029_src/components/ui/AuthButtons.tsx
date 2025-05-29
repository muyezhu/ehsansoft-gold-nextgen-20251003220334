'use client';

import { useAuth0 } from '../../hooks/useAuth0';
import { LogOut, LogIn, UserPlus, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { Button, buttonVariants } from "./button";
import { cn } from "../../lib/utils";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  returnTo?: string;
  className?: string;
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link" | "gold";
  size?: "default" | "sm" | "lg" | "icon";
};

/**
 * Login button that redirects to Auth0 login page
 */
export function LoginButton({ 
  children,
  returnTo,
  className = '',
  variant = "outline",
  size,
  ...props 
}: ButtonProps) {
  const { loginWithRedirect, isLoading } = useAuth0();

  const handleLogin = () => {
    loginWithRedirect({
      appState: returnTo ? { returnTo } : undefined,
    });
  };

  return (
    <Button
      onClick={handleLogin}
      disabled={isLoading}
      variant={variant}
      size={size}
      className={className}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      ) : (
        <LogIn className="mr-2 h-4 w-4" />
      )}
      {children || 'Log In'}
    </Button>
  );
}

/**
 * Signup button that redirects to Auth0 signup page
 */
export function SignupButton({ 
  children,
  returnTo,
  className = '',
  variant = "default",
  size,
  ...props 
}: ButtonProps) {
  const { loginWithRedirect, isLoading } = useAuth0();

  const handleSignup = () => {
    loginWithRedirect({
      appState: returnTo ? { returnTo } : undefined,
      authorizationParams: {
        screen_hint: 'signup',
      },
    });
  };

  return (
    <Button
      onClick={handleSignup}
      disabled={isLoading}
      variant={variant}
      size={size}
      className={className}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      ) : (
        <UserPlus className="mr-2 h-4 w-4" />
      )}
      {children || 'Sign Up'}
    </Button>
  );
}

/**
 * Logout button that logs out from Auth0
 */
export function LogoutButton({ 
  children,
  returnTo,
  className = '',
  variant = "outline",
  size,
  ...props 
}: ButtonProps) {
  const { logout, isLoading } = useAuth0();

  const handleLogout = () => {
    logout({
      logoutParams: {
        returnTo: returnTo || window.location.origin,
      },
    });
  };

  return (
    <Button
      onClick={handleLogout}
      disabled={isLoading}
      variant={variant}
      size={size}
      className={className}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      ) : (
        <LogOut className="mr-2 h-4 w-4" />
      )}
      {children || 'Log Out'}
    </Button>
  );
}

/**
 * Authentication buttons component that displays login/signup buttons or a user menu
 * based on the authentication state.
 */
export function AuthButtons() {
  const { isLoading, isAuthenticated, user } = useAuth0();
  const pathname = usePathname();
  const [currentPath, setCurrentPath] = useState('/');

  // Set the current path after component mounts (client-side only)
  useEffect(() => {
    setCurrentPath(pathname);
  }, [pathname]);

  // Display loading state
  if (isLoading) {
    return (
      <div className="flex items-center space-x-2">
        <Loader2 className="h-4 w-4 animate-spin text-gray-500" />
      </div>
    );
  }

  // If user is authenticated, show user menu
  if (isAuthenticated && user) {
    return (
      <div className="flex items-center space-x-2">
        <div className="mr-2 text-sm font-medium text-gray-700">
          {user.name || user.email || 'User'}
        </div>
        <Link 
          href="/dashboard" 
          className={cn(buttonVariants({ variant: "secondary", size: "sm" }))}
        >
          Dashboard
        </Link>
        <LogoutButton size="sm" returnTo="/" />
      </div>
    );
  }

  // If user is not authenticated, show login and signup buttons
  return (
    <div className="flex items-center space-x-2">
      <LoginButton 
        variant="ghost" 
        size="sm"
        returnTo={currentPath} 
      />
      <SignupButton 
        size="sm"
        returnTo={currentPath} 
      />
    </div>
  );
}