import { DynamicAdminAnalyticsDashboard } from '@/lib/dynamic-components';

export const metadata = {
  title: 'Admin Analytics | Melligold',
  description: 'Analytics dashboard for platform administrators',
};

export default function AdminAnalyticsPage() {
  return (
    <div className="container mx-auto py-6">
      <h1 className="text-2xl font-bold mb-6">Analytics Dashboard</h1>
      <DynamicAdminAnalyticsDashboard />
    </div>
  );
} 