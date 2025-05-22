'use client';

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

// Dynamically import chart components with proper typing
export const DynamicPriceChart: any = dynamic(
  () => import('@/components/charts/PriceChart').then(mod => mod.PriceChart),
  { 
    ssr: false,
    loading: () => <ChartSkeleton />
  }
);

export const DynamicLineChart: any = dynamic(
  () => import('@/components/ui/line-chart').then(mod => mod.LineChart),
  { 
    ssr: false,
    loading: () => <ChartSkeleton />
  }
);

// Dynamically import rich text editors
export const DynamicRichTextEditor: any = dynamic(
  () => import('@/components/admin/RichTextEditor').then(mod => mod.RichTextEditor),
  { 
    ssr: false,
    loading: () => <EditorSkeleton />
  }
);

export const DynamicTipTapEditor: any = dynamic(
  () => import('@/components/editor/TipTapEditor').then(mod => mod.TipTapEditor),
  { 
    ssr: false,
    loading: () => <EditorSkeleton />
  }
);

// Dynamically import map components
export const DynamicMapboxPicker: any = dynamic(
  () => import('@/components/ui/mapbox-picker').then(mod => mod.MapboxPicker),
  { 
    ssr: false,
    loading: () => <MapSkeleton />
  }
);

export const DynamicMapAddressPicker: any = dynamic(
  () => import('@/components/ui/map-address-picker').then(mod => mod.default),
  { 
    ssr: false,
    loading: () => <MapSkeleton />
  }
); 