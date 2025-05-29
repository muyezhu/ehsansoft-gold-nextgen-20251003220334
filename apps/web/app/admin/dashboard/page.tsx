"use client";

import React from 'react';
import dynamic from 'next/dynamic';
import { Suspense } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Metadata } from 'next';

// Import the component directly with dynamic
const AdminDashboard = dynamic(
  () => import('@/components/dashboard/AdminDashboard'),
  {
    ssr: false,
    loading: () => <AdminDashboardSkeleton />
  }
);

export const metadata: Metadata = {
  title: 'Admin Dashboard | MelliGold',
  description: 'Admin control panel for MelliGold platform',
};

export default function AdminDashboardPage() {
  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-8">Admin Dashboard</h1>
      
      <AdminDashboard />
    </div>
  );
}

// Skeleton component for loading state
function AdminDashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-white p-6 rounded-lg shadow-md">
            <Skeleton className="h-4 w-24 mb-2" />
            <Skeleton className="h-8 w-32 mb-1" />
            <Skeleton className="h-4 w-16" />
          </div>
        ))}
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[...Array(2)].map((_, i) => (
          <div key={i} className="bg-white p-6 rounded-lg shadow-md">
            <Skeleton className="h-6 w-36 mb-4" />
            <Skeleton className="w-full h-[300px]" />
          </div>
        ))}
      </div>
      
      <div className="bg-white p-6 rounded-lg shadow-md">
        <Skeleton className="h-6 w-36 mb-4" />
        <Skeleton className="w-full h-[300px]" />
      </div>
    </div>
  );
} 