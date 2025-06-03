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

import { useParams } from 'next/navigation';
import { apiEndpoints, ApiError, handleApiError } from '@/lib/api';
import AdminLayout from '../../../../components/layout/AdminLayout'; // Adjusted path
// Assuming a toast hook is available, similar to other admin pages
// import { useToast } from '@/components/ui/use-toast'; // Placeholder, might need adjustment

// Placeholder for user data structure
interface UserDetails {
  id: string;
  name: string;
  email: string;
  kyc_status: string;
  is_active: boolean;
  wallet_summaries?: any[]; // Replace any with actual type
  profile_information?: any; // Replace any with actual type
 main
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
          
  const userId = params.userId as string;

  // const { toast } = useToast(); // Placeholder for toast
  const showToast = (title: string, description: string, variant: 'default' | 'destructive' = 'default') => {
    // Replace with actual toast implementation
    alert(`${title}: ${description}`);
    console.log("Toast:", { title, description, variant });
  };


  const [user, setUser] = useState<UserDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  useEffect(() => {
    if (userId) {
      const fetchUserDetails = async () => {
        setIsLoading(true);
        setError(null);
        try {
          const response = await apiEndpoints.admin.getUserDetails(userId);
          setUser(response.data as UserDetails); // Assuming response.data contains user details
        } catch (err) {
          const apiError = handleApiError(err);
          setError(apiError.message);
          showToast('Error fetching user details', apiError.message, 'destructive');
        } finally {
          setIsLoading(false);
        }
      };
      fetchUserDetails();
    }
  }, [userId]);

  const handleUpdateStatus = async () => {
    if (!user) return;

    setIsUpdatingStatus(true);
    const newStatus = !user.is_active;
    try {
      await apiEndpoints.admin.updateUserStatus(userId, newStatus);
      setUser({ ...user, is_active: newStatus });
      showToast(
        'Success',
        `User status updated to ${newStatus ? 'Active' : 'Inactive'}.`,
        'default'
      );
    } catch (err) {
      const apiError = handleApiError(err);
      setError(apiError.message); // Also set general error if needed
      showToast('Error updating status', apiError.message, 'destructive');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  if (!userId) {
    return (
      <AdminLayout>
        <div className="p-6">
          <h1 className="text-2xl font-semibold mb-4">User Details</h1>
          <p>User ID is missing.</p>
        </div>
      </AdminLayout>
    );
  }

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="p-6">
          <h1 className="text-2xl font-semibold mb-4">User Details</h1>
 main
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

        <div className="p-6">
          <h1 className="text-2xl font-semibold mb-4">User Details</h1>
          <p className="text-red-500">Error: {error}</p>
 main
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

        <div className="p-6">
          <h1 className="text-2xl font-semibold mb-4">User Details</h1>
          <p>User not found.</p>
 main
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

  return (
    <AdminLayout>
      <div className="p-6">
        <h1 className="text-2xl font-semibold mb-6">User Details</h1>

        <div className="space-y-4">
          <section className="bg-white shadow sm:rounded-lg p-4">
            <h2 className="text-xl font-medium mb-3">General Information</h2>
            <p><strong>User ID:</strong> {user.id}</p>
            <p><strong>Name:</strong> {user.name || 'N/A'}</p>
            <p><strong>Email:</strong> {user.email || 'N/A'}</p>
            <p><strong>KYC Status:</strong> {user.kyc_status || 'N/A'}</p>
          </section>

          <section className="bg-white shadow sm:rounded-lg p-4">
            <h2 className="text-xl font-medium mb-3">Status</h2>
            <p>
              <strong>Current Status:</strong>{' '}
              <span className={user.is_active ? 'text-green-600' : 'text-red-600'}>
                {user.is_active ? 'Active' : 'Inactive'}
              </span>
            </p>
            <button
              onClick={handleUpdateStatus}
              disabled={isUpdatingStatus}
              className="mt-2 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-400"
            >
              {isUpdatingStatus
                ? 'Updating...'
                : user.is_active
                ? 'Deactivate User'
                : 'Activate User'}
            </button>
          </section>

          {user.wallet_summaries && user.wallet_summaries.length > 0 && (
            <section className="bg-white shadow sm:rounded-lg p-4">
              <h2 className="text-xl font-medium mb-3">Wallet Summaries</h2>
              {/* Placeholder for wallet summaries display */}
              <pre>{JSON.stringify(user.wallet_summaries, null, 2)}</pre>
            </section>
          )}

          {user.profile_information && (
            <section className="bg-white shadow sm:rounded-lg p-4">
              <h2 className="text-xl font-medium mb-3">Profile Information</h2>
              {/* Placeholder for profile information display */}
              <pre>{JSON.stringify(user.profile_information, null, 2)}</pre>
            </section>
          )}
 main
        </div>
      </div>
    </AdminLayout>
  );
}
