'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import AdminLayout from '../../../../components/layout/AdminLayout';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import Link from 'next/link';
import UserActions from '../UserActions'; // Adjusted path

// Assuming a User interface similar to the one in UsersPage
// We might need to expand this based on the actual API response for a single user
interface User {
  id: string;
  firstName?: string;
  lastName?: string;
  name?: string; // Fallback if firstName/lastName not available
  email: string;
  username?: string;
  kycStatus: 'Verified' | 'Pending' | 'Not Started' | 'Rejected';
  accountStatus: 'Active' | 'Suspended' | 'Deactivated' | 'Pending Approval';
  roles: string[];
  createdAt: string; // Registration date
  lastLogin?: string;
  // Add other fields as per your API response
  [key: string]: any; // For any other dynamic fields
}

export default function UserDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const userId = params.userId as string;

  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUserDetails = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/users/${userId}`);
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('User not found');
        }
        throw new Error(`Failed to fetch user details: ${response.statusText}`);
      }
      const data = await response.json();
      setUser(data.user);
    } catch (err: any) {
      setError(err.message);
      // Avoid double toast if fetch is called by handleActionSuccess
      if (!err.message.includes("action success")) {
         toast({
            title: 'Error',
            description: err.message,
            variant: 'destructive',
          });
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (userId) {
      fetchUserDetails();
    }
  }, [userId]); // Removed toast from dependencies, fetchUserDetails calls it directly

  const handleActionSuccess = (message: string) => {
    toast({
      title: 'Success',
      description: message,
      variant: 'default',
    });
    fetchUserDetails(); // Re-fetch user details to reflect changes
  };

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="flex h-full items-center justify-center">
          <p>Loading user details...</p>
        </div>
      </AdminLayout>
    );
  }

  if (error) {
    return (
      <AdminLayout>
        <div className="rounded-lg bg-white p-6 shadow-md">
          <div className="mb-4 flex items-center justify-between">
            <h1 className="text-2xl font-bold text-red-600">Error</h1>
            <Link href="/admin/users">
              <Button variant="outline">Back to User List</Button>
            </Link>
          </div>
          <p className="text-red-500">{error}</p>
        </div>
      </AdminLayout>
    );
  }

  if (!user) {
    return (
      <AdminLayout>
        <div className="rounded-lg bg-white p-6 shadow-md">
           <div className="mb-4 flex items-center justify-between">
            <h1 className="text-2xl font-bold">User Not Found</h1>
            <Link href="/admin/users">
              <Button variant="outline">Back to User List</Button>
            </Link>
          </div>
          <p>The requested user could not be found.</p>
        </div>
      </AdminLayout>
    );
  }

  // Helper to display data or a placeholder
  const displayField = (value: any, placeholder: string = 'N/A') => {
    if (value === null || typeof value === 'undefined' || value === '') {
      return <span className="text-gray-500">{placeholder}</span>;
    }
    if (Array.isArray(value)) {
      return value.length > 0 ? value.join(', ') : <span className="text-gray-500">{placeholder}</span>;
    }
    if (typeof value === 'string' && (value.includes('T00:00:00.000Z') || value.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/))) {
      return new Date(value).toLocaleDateString();
    }
    return value.toString();
  };

  const getKycStatusClass = (status: User['kycStatus']) => {
    switch (status) {
      case 'Verified': return 'bg-green-100 text-green-800';
      case 'Pending': return 'bg-yellow-100 text-yellow-800';
      case 'Not Started': return 'bg-gray-100 text-gray-800';
      case 'Rejected': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getAccountStatusClass = (status: User['accountStatus']) => {
    switch (status) {
      case 'Active': return 'bg-green-100 text-green-800';
      case 'Suspended': return 'bg-orange-100 text-orange-800';
      case 'Deactivated': return 'bg-red-100 text-red-800';
      case 'Pending Approval': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };


  return (
    <AdminLayout>
      <div className="rounded-lg bg-white p-6 shadow-md">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-3xl font-bold">
            User Profile: {displayField(user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : user.name)}
          </h1>
          <Link href="/admin/users">
            <Button variant="outline">Back to User List</Button>
          </Link>
        </div>

        {/* User Details Grid */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-md border border-gray-200 p-4">
            <h3 className="mb-2 text-lg font-semibold text-gray-700">Personal Information</h3>
            <p><strong>ID:</strong> {displayField(user.id)}</p>
            <p><strong>First Name:</strong> {displayField(user.firstName)}</p>
            <p><strong>Last Name:</strong> {displayField(user.lastName)}</p>
            <p><strong>Username:</strong> {displayField(user.username)}</p>
            <p><strong>Email:</strong> {displayField(user.email)}</p>
          </div>

          <div className="rounded-md border border-gray-200 p-4">
            <h3 className="mb-2 text-lg font-semibold text-gray-700">Account Status</h3>
            <p>
              <strong>KYC Status:</strong>
              <span className={`ml-2 rounded-full px-2 py-1 text-xs font-semibold ${getKycStatusClass(user.kycStatus)}`}>
                {displayField(user.kycStatus)}
              </span>
            </p>
            <p>
              <strong>Account Status:</strong>
              <span className={`ml-2 rounded-full px-2 py-1 text-xs font-semibold ${getAccountStatusClass(user.accountStatus)}`}>
                {displayField(user.accountStatus)}
              </span>
            </p>
            <p><strong>Roles:</strong> {displayField(user.roles)}</p>
          </div>

          <div className="rounded-md border border-gray-200 p-4">
            <h3 className="mb-2 text-lg font-semibold text-gray-700">Timestamps</h3>
            <p><strong>Registration Date:</strong> {displayField(user.createdAt)}</p>
            <p><strong>Last Login:</strong> {displayField(user.lastLogin)}</p>
          </div>
        </div>

        {/* User Actions Section */}
        <div className="mt-8 rounded-md border border-gray-200 p-4">
          <h3 className="mb-4 text-lg font-semibold text-gray-700">User Actions</h3>
          <div className="flex space-x-3">
            <UserActions
              userId={user.id}
              userName={user.name || user.username || 'User'}
              onActionSuccess={handleActionSuccess}
            />
            {/* Add other specific actions if needed, e.g., Edit button */}
            <Button variant="outline" onClick={() => router.push(`/admin/users/${userId}/edit`)} disabled>
              Edit User (Placeholder)
            </Button>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
