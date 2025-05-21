"use client";

import { useEffect } from 'react';
import { ResponsiveLayout } from '@/components/layout/ResponsiveLayout';
import { DashboardGrid } from '@/components/dashboard/DashboardGrid';
import { DashboardProvider } from '@/lib/dashboard/dashboard-context';
import { ThemeProvider } from '@/lib/theme/theme-provider';

export default function DashboardPage() {
  // Check for client-side rendering to avoid hydration issues
  useEffect(() => {
    // This block will only run on the client
    const htmlElement = document.documentElement;
    
    // Apply saved theme or use system preference
    const savedTheme = localStorage.getItem('melligold-theme') || 'system';
    if (savedTheme === 'dark') {
      htmlElement.classList.add('dark');
    } else if (savedTheme === 'light') {
      htmlElement.classList.add('light');
    } else {
      // Use system preference
      if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
        htmlElement.classList.add('dark');
      } else {
        htmlElement.classList.add('light');
      }
    }
  }, []);

  return (
    <ThemeProvider>
      <DashboardProvider>
        <ResponsiveLayout>
          <div className="max-w-7xl mx-auto">
            <DashboardGrid />
          </div>
        </ResponsiveLayout>
      </DashboardProvider>
    </ThemeProvider>
  );
} 