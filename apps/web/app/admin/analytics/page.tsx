import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import AdminAnalyticsDashboard from '@/components/admin/AdminAnalyticsDashboard';

export const metadata = {
  title: 'Admin Analytics | Melligold',
  description: 'Analytics dashboard for platform administrators',
};

export default async function AdminAnalyticsPage() {
  const session = await getSession();
  
  // Check if user is authenticated and is an admin
  if (!session || session.user.role !== 'ADMIN') {
    redirect('/login?callbackUrl=/admin/analytics');
  }
  
  return (
    <main className="p-6">
      <AdminAnalyticsDashboard />
    </main>
  );
} 