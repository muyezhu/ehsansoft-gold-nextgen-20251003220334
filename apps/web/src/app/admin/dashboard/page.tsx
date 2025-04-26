import { Metadata } from 'next';
import AdminDashboard from '@/components/dashboard/AdminDashboard';
import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';

export const metadata: Metadata = {
  title: 'Admin Dashboard | MelliGold Trading Platform',
  description: 'Monitor key metrics and platform activity',
};

export default async function AdminDashboardPage() {
  const session = await getSession();
  
  // Check if user is authenticated and is an admin
  if (!session || session.user.role !== 'ADMIN') {
    redirect('/login?callbackUrl=/admin/dashboard');
  }
  
  return (
    <main>
      <AdminDashboard />
    </main>
  );
} 