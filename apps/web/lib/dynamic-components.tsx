'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { Skeleton } from '@/components/ui/skeleton';

/**
 * Dynamic imports for heavy components to reduce initial bundle size
 * These components are only loaded when they are needed
 */

// Loading placeholder for charts
const ChartSkeleton = () => (
  <div className="w-full h-full min-h-[400px] rounded-md border p-4">
    <Skeleton className="w-full h-6 mb-4" />
    <div className="flex justify-between items-center mb-8">
      <Skeleton className="w-24 h-8" />
      <Skeleton className="w-32 h-8" />
    </div>
    <Skeleton className="w-full h-[300px]" />
  </div>
);

// Loading placeholder for rich text editor
const EditorSkeleton = () => (
  <div className="w-full border rounded-md">
    <div className="border-b p-2 flex flex-wrap gap-1">
      {Array.from({ length: 12 }).map((_, i) => (
        <Skeleton key={i} className="w-8 h-8 rounded-md" />
      ))}
    </div>
    <div className="p-4">
      <Skeleton className="w-full h-6 mb-2" />
      <Skeleton className="w-3/4 h-6 mb-2" />
      <Skeleton className="w-5/6 h-6" />
    </div>
  </div>
);

// Loading placeholder for maps
const MapSkeleton = () => (
  <div className="w-full h-[400px] rounded-md border bg-muted/30 flex items-center justify-center">
    <div className="text-center">
      <Skeleton className="w-16 h-16 rounded-full mx-auto mb-4" />
      <Skeleton className="w-48 h-6 mx-auto" />
    </div>
  </div>
);

// Loading placeholder for QR code
const QRCodeSkeleton = () => (
  <div className="w-full max-w-[200px] h-[200px] rounded-md border bg-muted/30 flex items-center justify-center mx-auto">
    <div className="text-center">
      <Skeleton className="w-20 h-20 rounded-md mx-auto mb-2" />
      <Skeleton className="w-24 h-4 mx-auto" />
    </div>
  </div>
);

// Loading placeholder for dashboard
const DashboardSkeleton = () => (
  <div className="space-y-6">
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="p-6 border rounded-lg">
          <Skeleton className="h-4 w-24 mb-2" />
          <Skeleton className="h-8 w-32 mb-1" />
          <Skeleton className="h-4 w-16" />
        </div>
      ))}
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="border rounded-lg p-4">
        <Skeleton className="h-6 w-36 mb-4" />
        <Skeleton className="w-full h-[300px]" />
      </div>
      <div className="border rounded-lg p-4">
        <Skeleton className="h-6 w-36 mb-4" />
        <Skeleton className="w-full h-[300px]" />
      </div>
    </div>
  </div>
);

// Loading placeholder for wallet charts
const WalletChartSkeleton = () => (
  <div className="space-y-6">
    <div className="flex justify-between items-center">
      <Skeleton className="h-6 w-36" />
      <div className="flex space-x-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-8 w-10 rounded-md" />
        ))}
      </div>
    </div>
    <Skeleton className="w-full h-[300px] rounded-md" />
  </div>
);

// Loading placeholder for analytics widget
const AnalyticsWidgetSkeleton = () => (
  <div className="space-y-6">
    <div className="flex justify-between items-center">
      <Skeleton className="h-6 w-36" />
      <Skeleton className="h-8 w-24 rounded-md" />
    </div>
    <div className="flex space-x-2 mb-4">
      <Skeleton className="h-8 w-32 rounded-md" />
      <Skeleton className="h-8 w-32 rounded-md" />
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-4">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="p-3 rounded-md border">
          <div className="flex items-center justify-between mb-2">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-4 rounded-full" />
          </div>
          <Skeleton className="h-6 w-16 mb-1" />
          <Skeleton className="h-4 w-12" />
        </div>
      ))}
    </div>
    <Skeleton className="w-full h-[250px] rounded-md" />
  </div>
);

// Dynamically import PriceChart component
export const DynamicPriceChart = dynamic(
  () => import('@/components/charts/PriceChart').then(mod => mod.PriceChart),
  { 
    ssr: false,
    loading: () => <ChartSkeleton />
  }
);

export const DynamicLineChart = dynamic(
  () => import('@/components/ui/line-chart').then(mod => mod.LineChart),
  { 
    ssr: false,
    loading: () => <ChartSkeleton />
  }
);

// Dynamically import rich text editors
export const DynamicRichTextEditor = dynamic(
  () => import('@/components/admin/RichTextEditor').then(mod => mod.RichTextEditor),
  { 
    ssr: false,
    loading: () => <EditorSkeleton />
  }
);

export const DynamicTipTapEditor = dynamic(
  () => import('@/components/editor/TipTapEditor').then(mod => mod.TipTapEditor),
  { 
    ssr: false,
    loading: () => <EditorSkeleton />
  }
);

// Dynamically import map components
export const DynamicMapboxPicker = dynamic(
  () => import('@/components/ui/mapbox-picker').then(mod => mod.MapboxPicker),
  { 
    ssr: false,
    loading: () => <MapSkeleton />
  }
);

export const DynamicMapAddressPicker = dynamic(
  () => import('@/components/ui/map-address-picker').then(mod => mod.default),
  { 
    ssr: false,
    loading: () => <MapSkeleton />
  }
);

// Create a wrapper component for QRCode that we can dynamically import
interface QRCodeGeneratorProps {
  value: string;
  size?: number;
  onGenerated?: (dataUrl: string) => void;
}

export const QRCodeGenerator = dynamic(
  () => import('./dynamic-qrcode').then(mod => mod.QRCodeGenerator),
  {
    ssr: false,
    loading: () => <QRCodeSkeleton />
  }
);

// Dynamically import the AdminAnalyticsDashboard component
export const DynamicAdminAnalyticsDashboard = dynamic(
  () => import('@/components/admin/AdminAnalyticsDashboard').then(mod => {
    // Handle both default and named exports
    return mod.default || mod;
  }),
  {
    ssr: false,
    loading: () => <DashboardSkeleton />
  }
);

// Dynamically import AdminDashboard with recharts
export const DynamicAdminDashboard = dynamic(
  () => import('@/components/dashboard/AdminDashboard').then(mod => {
    // Handle default export
    return mod.default;
  }),
  {
    ssr: false,
    loading: () => <DashboardSkeleton />
  }
);

// Dynamically import AnalyticsWidget with recharts
export const DynamicAnalyticsWidget = dynamic(
  () => import('@/components/admin/widgets/AnalyticsWidget').then(mod => mod.AnalyticsWidget),
  {
    ssr: false,
    loading: () => <AnalyticsWidgetSkeleton />
  }
);

// Create a component to wrap the ChartSection component
export const DynamicGoldWalletChart = dynamic(
  () => import('@/app/customer/wallet/gold/ChartSection').then(mod => mod.default),
  {
    ssr: false,
    loading: () => <WalletChartSkeleton />
  }
);

// Dynamically import MarketTrendsWidget with recharts
export const DynamicMarketTrendsWidget = dynamic(
  () => import('@/components/dashboard/widgets/MarketTrendsWidget').then(mod => mod.MarketTrendsWidget),
  {
    ssr: false,
    loading: () => <ChartSkeleton />
  }
); // Dynamically import widgets that are not commonly used
export const DynamicMarketDataWidget = dynamic(
  () => import('@/components/widgets/MarketDataWidget').then(mod => mod.MarketDataWidget),
  { ssr: false, loading: () => <ChartSkeleton /> }
);

export const DynamicPriceChartWidget = dynamic(
  () => import('@/components/widgets/PriceChart').then(mod => mod.PriceChartWidget),
  { ssr: false, loading: () => <ChartSkeleton /> }
);

export const DynamicPortfolioChartWidget = dynamic(
  () => import('@/components/widgets/PortfolioChart').then(mod => mod.PortfolioChartWidget),
  { ssr: false, loading: () => <ChartSkeleton /> }
);

export const DynamicWalletSummaryWidget = dynamic(
  () => import('@/components/widgets/WalletSummary').then(mod => mod.WalletSummaryWidget),
  { ssr: false, loading: () => <DashboardSkeleton /> }
);

export const DynamicRecentTransactionsWidget = dynamic(
  () => import('@/components/widgets/RecentTransactions').then(mod => mod.RecentTransactionsWidget),
  { ssr: false, loading: () => <DashboardSkeleton /> }
);

export const DynamicNotificationsWidget = dynamic(
  () => import('@/components/dashboard/widgets/NotificationsWidget').then(mod => mod.NotificationsWidget),
  { ssr: false, loading: () => <DashboardSkeleton /> }
);

