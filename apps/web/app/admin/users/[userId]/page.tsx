'use client';

import { useEffect, useState } from 'react';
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
}

export default function UserDetailPage() {
  const params = useParams();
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
          <p>Loading user details...</p>
        </div>
      </AdminLayout>
    );
  }

  if (error) {
    return (
      <AdminLayout>
        <div className="p-6">
          <h1 className="text-2xl font-semibold mb-4">User Details</h1>
          <p className="text-red-500">Error: {error}</p>
        </div>
      </AdminLayout>
    );
  }

  if (!user) {
    return (
      <AdminLayout>
        <div className="p-6">
          <h1 className="text-2xl font-semibold mb-4">User Details</h1>
          <p>User not found.</p>
        </div>
      </AdminLayout>
    );
  }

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
        </div>
      </div>
    </AdminLayout>
  );
}
