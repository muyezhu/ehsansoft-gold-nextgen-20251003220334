'use client';

import Link from 'next/link';
import AdminLayout from '../../../components/layout/AdminLayout';

export default function UsersPage() {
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
            />
            <button className="rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700">
              Search
            </button>
          </div>
          <button className="rounded-md bg-green-600 px-4 py-2 text-white hover:bg-green-700">
            Add User
          </button>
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
              {[1, 2, 3, 4, 5].map((user, i) => (
                <tr key={i}>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900">USR-{10000 + i}</td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900">User {i+1}</td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900">user{i+1}@example.com</td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm">
                    <span className={`rounded-full px-2 py-1 text-xs font-semibold ${
                      i % 3 === 0 ? 'bg-green-100 text-green-800' : 
                      i % 3 === 1 ? 'bg-yellow-100 text-yellow-800' : 
                      'bg-red-100 text-red-800'
                    }`}>
                      {i % 3 === 0 ? 'Verified' : i % 3 === 1 ? 'Pending' : 'Not Started'}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900">
                    {new Date(2023, 0, i+1).toLocaleDateString()}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm">
                    <Link href={`/admin/users/USR-${10000 + i}`} passHref>
                      <a className="mr-2 rounded bg-blue-100 px-2 py-1 text-xs font-semibold text-blue-800 hover:bg-blue-200">
                        View Details
                      </a>
                    </Link>
                    <button className="rounded bg-red-100 px-2 py-1 text-xs font-semibold text-red-800 hover:bg-red-200">
                      Suspend
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        <div className="mt-4 flex items-center justify-between">
          <p className="text-sm text-gray-500">Showing 1 to 5 of 100 users</p>
          <div className="flex gap-2">
            <button className="rounded-md border border-gray-300 px-3 py-1 text-sm hover:bg-gray-50">
              Previous
            </button>
            <button className="rounded-md bg-blue-100 px-3 py-1 text-sm text-blue-800">1</button>
            <button className="rounded-md border border-gray-300 px-3 py-1 text-sm hover:bg-gray-50">2</button>
            <button className="rounded-md border border-gray-300 px-3 py-1 text-sm hover:bg-gray-50">3</button>
            <button className="rounded-md border border-gray-300 px-3 py-1 text-sm hover:bg-gray-50">
              Next
            </button>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
} 