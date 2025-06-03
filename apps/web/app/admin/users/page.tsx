'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation'; // Import useRouter
import Link from 'next/link';
import AdminLayout from '../../../components/layout/AdminLayout';
import { useToast } from '../../../components/ui/use-toast';
import UserActions from './UserActions';
import { Button } from '@/components/ui/button'; // Import Button
import Link from 'next/link'; // Import Link

// Define a type for the user data
interface User {
  id: string;
  name: string;
  email: string;
  kycStatus: 'Verified' | 'Pending' | 'Not Started';
  createdAt: string; // Assuming join date is in ISO format
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const limit = 10; // Items per page
  const { toast } = useToast();
  const router = useRouter(); // Initialize useRouter

  const fetchUsers = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const queryParams = new URLSearchParams();
      if (searchTerm) {
        queryParams.append('search', searchTerm);
      }
      queryParams.append('page', currentPage.toString());
      queryParams.append('limit', limit.toString());

      const response = await fetch(`/api/admin/users?${queryParams.toString()}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch users: ${response.statusText}`);
      }
      const data = await response.json(); // Assuming API returns { users: [], totalPages: X, totalItems: Y }
      setUsers(data.users || []);
      setTotalPages(data.totalPages || 1);
      setTotalItems(data.totalItems || 0);
    } catch (err: any) {
      setError(err.message);
      // Do not toast here if fetchUsers is called by onActionSuccess, as UserActions already toasts.
      // Only toast if it's a direct user interaction causing the fetch (e.g. pagination, search)
      // For simplicity, we'll keep it for now, but in a larger app, you might want more granular control.
      if (!err.message.includes("action success")) { // Avoid double toast
        toast({
          title: 'Error fetching users',
          description: err.message,
          variant: 'destructive',
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [searchTerm, currentPage]);

  // Callback for UserActions to trigger a data refresh
  const handleActionSuccess = (message: string) => {
    toast({
      title: 'Success',
      description: message,
      variant: 'default', // Or 'success' if you have that variant
    });
    fetchUsers(); // Re-fetch users to reflect changes
  };

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(event.target.value);
  };

  const handleSearchSubmit = () => {
    // fetchUsers is already called by the useEffect when searchTerm changes.
    // If you prefer an explicit button click to trigger search,
    // you can call fetchUsers() here and remove searchTerm from useEffect dependency array.
    // For now, searching as the user types (debounced ideally) is fine.
    // If searchTerm changes, useEffect will trigger fetchUsers, resetting to page 1 implicitly if desired
    if (currentPage !== 1) setCurrentPage(1); // Reset to page 1 on new search
    else fetchUsers(); // If already on page 1, just fetch
  };

  const handlePreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const getKycStatusClass = (status: User['kycStatus']) => {
    switch (status) {
      case 'Verified':
        return 'bg-green-100 text-green-800';
      case 'Pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'Not Started':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <AdminLayout>
      <div className="rounded-lg bg-white p-6 shadow-md">
        <h1 className="mb-6 text-2xl font-bold">User Management</h1>
        
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Search users..."
              className="rounded-md border border-gray-300 px-4 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
              value={searchTerm}
              onChange={handleSearchChange}
            />
            <button
              className="rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
              onClick={handleSearchSubmit}
            >
              Search
            </button>
          </div>
          <Link href="/admin/users/add">
            <Button className="rounded-md bg-green-600 px-4 py-2 text-white hover:bg-green-700">
              Add User
            </Button>
          </Link>
        </div>
        
        <div className="overflow-hidden rounded-lg border border-gray-200">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Email</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">KYC Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Joined</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="whitespace-nowrap px-6 py-4 text-center text-sm text-gray-500">
                    Loading users...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={6} className="whitespace-nowrap px-6 py-4 text-center text-sm text-red-500">
                    Error: {error}
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="whitespace-nowrap px-6 py-4 text-center text-sm text-gray-500">
                    No users found.
                  <td className="whitespace-nowrap px-6 py-4 text-sm">
                    <Link href={`/admin/users/USR-${10000 + i}`} passHref>
                      <a className="mr-2 rounded bg-blue-100 px-2 py-1 text-xs font-semibold text-blue-800 hover:bg-blue-200">
                        View Details
                      </a>
                    </Link>
                    <button className="rounded bg-red-100 px-2 py-1 text-xs font-semibold text-red-800 hover:bg-red-200">
                      Suspend
                    </button>
 main
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user.id}>
                    <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900">{user.id}</td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900">{user.name}</td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900">{user.email}</td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm">
                      <span className={`rounded-full px-2 py-1 text-xs font-semibold ${getKycStatusClass(user.kycStatus)}`}>
                        {user.kycStatus}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm">
                      <UserActions
                        userId={user.id}
                        userName={user.name}
                        onActionSuccess={handleActionSuccess}
                      />
                       <Button
                        variant="outline"
                        size="sm"
                        className="ml-2"
                        onClick={() => router.push(`/admin/users/${user.id}`)}
                      >
                        View Details
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        
        <div className="mt-4 flex items-center justify-between">
          <p className="text-sm text-gray-500">
            Showing {Math.min((currentPage - 1) * limit + 1, totalItems)} to {Math.min(currentPage * limit, totalItems)} of {totalItems} users
          </p>
          <div className="flex gap-2">
            <button
              className="rounded-md border border-gray-300 px-3 py-1 text-sm hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
              onClick={handlePreviousPage}
              disabled={currentPage === 1 || isLoading}
            >
              Previous
            </button>
            {/* Basic page number display, can be expanded */}
            <button className="rounded-md bg-blue-100 px-3 py-1 text-sm text-blue-800">
              {currentPage}
            </button>
            <button
              className="rounded-md border border-gray-300 px-3 py-1 text-sm hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
              onClick={handleNextPage}
              disabled={currentPage === totalPages || isLoading}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}