import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { RoleManagement } from '@/components/admin/RoleManagement';

export const metadata = {
  title: 'Role Management | Melligold',
  description: 'Manage roles and permissions for users',
};

export default async function RolesPage() {
  const session = await getSession();
  
  // Check if user is authenticated and is an admin
  if (!session || session.user.role !== 'admin') {
    redirect('/login?callbackUrl=/admin/roles');
  }
  
  return (
    <main className="p-6">
      <RoleManagement />
    </main>
  );
} 