import React, { createContext, useContext, useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useSupabase } from '@/hooks/useSupabase';

interface AuthContextType {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: any | null;
  checkAuth: () => Promise<boolean>;
  signOut: () => Promise<void>;
}

// List of paths that don't require authentication
const PUBLIC_PATHS = [
  '/',
  '/auth/login',
  '/auth/register',
  '/auth/forget',
  '/about-us',
  '/contact-us',
  '/faq',
  '/blog',
];

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { supabase } = useSupabase();
  const router = useRouter();
  const pathname = usePathname();
  
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [user, setUser] = useState<any | null>(null);
  
  // Check if the current path requires authentication
  const isPublicPath = () => {
    return PUBLIC_PATHS.some(path => pathname === path) || 
           pathname?.startsWith('/blog/') || 
           pathname?.startsWith('/about-us/');
  };
  
  // Check authentication status
  const checkAuth = async () => {
    try {
      setIsLoading(true);
      const { data: { session }, error } = await supabase.auth.getSession();
      
      if (error) {
        console.error('Error checking auth:', error);
        setIsAuthenticated(false);
        setUser(null);
        return false;
      }
      
      if (session?.user) {
        setIsAuthenticated(true);
        setUser(session.user);
        return true;
      } else {
        setIsAuthenticated(false);
        setUser(null);
        return false;
      }
    } catch (error) {
      console.error('Error in checkAuth:', error);
      setIsAuthenticated(false);
      setUser(null);
      return false;
    } finally {
      setIsLoading(false);
    }
  };
  
  // Sign out function
  const signOut = async () => {
    try {
      await supabase.auth.signOut();
      setIsAuthenticated(false);
      setUser(null);
      router.push('/auth/login');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };
  
  // Setup auth state listener
  useEffect(() => {
    // Initial auth check
    checkAuth();
    
    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_IN' && session) {
          setIsAuthenticated(true);
          setUser(session.user);
        } else if (event === 'SIGNED_OUT') {
          setIsAuthenticated(false);
          setUser(null);
        } else if (event === 'TOKEN_REFRESHED') {
          // Handle token refresh
          if (session) {
            setIsAuthenticated(true);
            setUser(session.user);
          }
        }
      }
    );
    
    // Cleanup listener on component unmount
    return () => {
      subscription.unsubscribe();
    };
  }, [supabase.auth, router]);
  
  // Handle redirects based on auth state
  useEffect(() => {
    if (isLoading) return;
    
    const isPublic = isPublicPath();
    
    if (!isAuthenticated && !isPublic) {
      // Redirect to login if trying to access protected route while not authenticated
      router.push('/auth/login');
    }
  }, [isAuthenticated, isLoading, pathname, router]);
  
  const value = {
    isAuthenticated,
    isLoading,
    user,
    checkAuth,
    signOut,
  };
  
  return (
    <AuthContext.Provider value={value}>
      {/* Show loading state or children based on whether we're checking auth */}
      {isLoading && !isPublicPath() ? (
        <div className="flex items-center justify-center min-h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
} 