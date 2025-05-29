import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/router';
import { api } from '@/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';

// Types for auth context
interface AuthContextType {
  isAuthenticated: boolean;
  token: string | null;
  user: any | null;
  isLoading: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  handleAuthCallback: (code: string, state: string, verifier: string) => Promise<void>;
}

// Create context
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Auth provider component
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<any | null>(null);
  const router = useRouter();
  const queryClient = useQueryClient();

  // Initialize auth state from localStorage
  useEffect(() => {
    const storedToken = localStorage.getItem('accessToken');
    if (storedToken) {
      setToken(storedToken);
      fetchUserProfile(storedToken);
    } else {
      setIsLoading(false);
    }
  }, []);

  // Fetch user profile when token changes
  const fetchUserProfile = async (currentToken: string) => {
    try {
      setIsLoading(true);
      const response = await api.get('/auth/user', {
        headers: {
          Authorization: `Bearer ${currentToken}`
        }
      });
      setUser(response.data);
    } catch (error) {
      console.error('Error fetching user profile:', error);
      // If we can't fetch the user profile, the token might be invalid
      setToken(null);
      localStorage.removeItem('accessToken');
      localStorage.removeItem('idToken');
      localStorage.removeItem('refreshToken');
    } finally {
      setIsLoading(false);
    }
  };

  // Start login flow with PKCE
  const login = async () => {
    try {
      setIsLoading(true);
      
      // Start Auth0 PKCE flow
      const response = await api.post('/auth/login', {
        redirect_uri: `${window.location.origin}/auth/callback`,
      });

      // Store PKCE values in localStorage
      localStorage.setItem('auth_state', response.data.state);
      localStorage.setItem('code_verifier', response.data.code_verifier);
      
      // Redirect to Auth0 login page
      window.location.href = response.data.authorization_url;
    } catch (error) {
      console.error('Login error:', error);
      setIsLoading(false);
    }
  };

  // Exchange code for token in callback
  const handleAuthCallback = async (code: string, state: string, verifier: string) => {
    try {
      setIsLoading(true);
      
      // Exchange code for tokens
      const response = await api.post('/auth/token', {
        code,
        state,
        code_verifier: verifier,
        redirect_uri: `${window.location.origin}/auth/callback`,
      });
      
      // Store tokens
      const { access_token, id_token, refresh_token } = response.data;
      localStorage.setItem('accessToken', access_token);
      localStorage.setItem('idToken', id_token);
      
      if (refresh_token) {
        localStorage.setItem('refreshToken', refresh_token);
      }
      
      setToken(access_token);
      
      // Fetch user profile
      await fetchUserProfile(access_token);
      
      // Redirect to home or intended destination
      router.push('/dashboard');
    } catch (error) {
      console.error('Token exchange error:', error);
      setIsLoading(false);
      // Redirect to login error page
      router.push('/auth/error');
    }
  };

  // Token refresh mutation
  const refreshTokenMutation = useMutation({
    mutationFn: async () => {
      const refreshToken = localStorage.getItem('refreshToken');
      if (!refreshToken) throw new Error('No refresh token available');
      
      const response = await api.post('/auth/refresh', {
        refresh_token: refreshToken,
      });
      
      return response.data;
    },
    onSuccess: (data) => {
      const { access_token, id_token, refresh_token } = data;
      localStorage.setItem('accessToken', access_token);
      localStorage.setItem('idToken', id_token);
      
      if (refresh_token) {
        localStorage.setItem('refreshToken', refresh_token);
      }
      
      setToken(access_token);
      fetchUserProfile(access_token);
    },
  });

  // Logout function
  const logout = async () => {
    try {
      // Clear auth state
      setToken(null);
      setUser(null);
      
      // Clear localStorage
      localStorage.removeItem('accessToken');
      localStorage.removeItem('idToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('auth_state');
      localStorage.removeItem('code_verifier');
      
      // Invalidate all queries
      queryClient.clear();
      
      // Redirect to Auth0 logout
      window.location.href = `${api.defaults.baseURL}/auth/logout?redirect_uri=${encodeURIComponent(window.location.origin)}`;
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  // Auth context value
  const value = useMemo(
    () => ({
      isAuthenticated: !!token,
      token,
      user,
      isLoading,
      login,
      logout,
      handleAuthCallback,
    }),
    [token, user, isLoading]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// Hook for using auth
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

// Global API token interceptor
export function useAuthInterceptor() {
  const { token, logout } = useAuth();
  
  useEffect(() => {
    // Request interceptor to add token to requests
    const requestInterceptor = api.interceptors.request.use((config) => {
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });
    
    // Response interceptor to handle auth errors
    const responseInterceptor = api.interceptors.response.use(
      (response) => response,
      async (error) => {
        // If token is expired or invalid
        if (error.response?.status === 401) {
          // Try to refresh token first
          try {
            const refreshToken = localStorage.getItem('refreshToken');
            if (refreshToken) {
              // Attempt to refresh token
              const response = await api.post('/auth/refresh', {
                refresh_token: refreshToken,
              });
              
              const { access_token } = response.data;
              localStorage.setItem('accessToken', access_token);
              
              // Retry failed request with new token
              error.config.headers.Authorization = `Bearer ${access_token}`;
              return api(error.config);
            }
          } catch (refreshError) {
            // If refresh fails, logout
            console.error('Token refresh failed:', refreshError);
            logout();
          }
        }
        
        return Promise.reject(error);
      }
    );
    
    // Clean up interceptors
    return () => {
      api.interceptors.request.eject(requestInterceptor);
      api.interceptors.response.eject(responseInterceptor);
    };
  }, [token, logout]);
  
  return null;
} 