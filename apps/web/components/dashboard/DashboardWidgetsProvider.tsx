"use client";

import React, { useState, useEffect } from 'react';
import { useToast } from '@/components/ui/use-toast';

interface DashboardWidgetsProviderProps {
  children: React.ReactNode;
}

export function DashboardWidgetsProvider({ children }: DashboardWidgetsProviderProps) {
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  // Fetch dashboard configuration
  useEffect(() => {
    const fetchDashboardSettings = async () => {
      try {
        setIsLoading(true);
        const response = await fetch('/api/dashboard/settings');
        
        if (!response.ok) {
          throw new Error('Failed to fetch dashboard settings');
        }
        
        // Successfully fetched settings
      } catch (error) {
        console.error('Error fetching dashboard settings:', error);
        
        toast({
          variant: "destructive",
          title: "Error loading dashboard",
          description: "Could not load your dashboard configuration. Using default layout."
        });
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchDashboardSettings();
  }, [toast]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-primary"></div>
        <span className="ml-2">Loading dashboard...</span>
      </div>
    );
  }

  return <>{children}</>;
} 