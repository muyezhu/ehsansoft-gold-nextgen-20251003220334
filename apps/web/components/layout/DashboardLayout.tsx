"use client";

import React from 'react';
import { ResponsiveLayout } from './ResponsiveLayout';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

/**
 * DashboardLayout wraps ResponsiveLayout to provide consistent dashboard UI
 */
export default function DashboardLayout({ children }: DashboardLayoutProps) {
  return (
    <ResponsiveLayout>
      {children}
    </ResponsiveLayout>
  );
} 