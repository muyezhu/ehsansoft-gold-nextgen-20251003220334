"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AuditLogsSummary } from "@/components/admin/AuditLogsSummary";

export default function AdminDashboard() {
  const router = useRouter();

  return (
    <div className="rounded-lg bg-white p-6 shadow-md">
      <h1 className="mb-6 text-2xl font-bold">Admin Dashboard</h1>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg bg-blue-50 p-4 shadow">
          <h2 className="text-lg font-semibold text-blue-700">Users</h2>
          <p className="mt-2 text-3xl font-bold">12,345</p>
          <p className="mt-1 text-sm text-gray-500">Total registered users</p>
        </div>

        <div className="rounded-lg bg-green-50 p-4 shadow">
          <h2 className="text-lg font-semibold text-green-700">Orders</h2>
          <p className="mt-2 text-3xl font-bold">1,234</p>
          <p className="mt-1 text-sm text-gray-500">Total orders</p>
        </div>

        <div className="rounded-lg bg-yellow-50 p-4 shadow">
          <h2 className="text-lg font-semibold text-yellow-700">Revenue</h2>
          <p className="mt-2 text-3xl font-bold">$12,345,678</p>
          <p className="mt-1 text-sm text-gray-500">Total revenue</p>
        </div>

        <div className="rounded-lg bg-purple-50 p-4 shadow">
          <h2 className="text-lg font-semibold text-purple-700">Pending KYC</h2>
          <p className="mt-2 text-3xl font-bold">123</p>
          <p className="mt-1 text-sm text-gray-500">Awaiting verification</p>
        </div>
      </div>

      <div className="mt-8 rounded-lg bg-white p-4 shadow">
        <h2 className="mb-4 text-xl font-semibold">Recent Activity</h2>
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                Event
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                User
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                Time
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                Status
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 bg-white">
            <tr>
              <td className="whitespace-nowrap px-6 py-4">New Order #12345</td>
              <td className="whitespace-nowrap px-6 py-4">
                john.doe@example.com
              </td>
              <td className="whitespace-nowrap px-6 py-4">2 minutes ago</td>
              <td className="whitespace-nowrap px-6 py-4">
                <span className="rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-800">
                  Completed
                </span>
              </td>
            </tr>
            <tr>
              <td className="whitespace-nowrap px-6 py-4">KYC Verification</td>
              <td className="whitespace-nowrap px-6 py-4">
                jane.smith@example.com
              </td>
              <td className="whitespace-nowrap px-6 py-4">15 minutes ago</td>
              <td className="whitespace-nowrap px-6 py-4">
                <span className="rounded-full bg-yellow-100 px-2 py-1 text-xs font-semibold text-yellow-800">
                  Pending
                </span>
              </td>
            </tr>
            <tr>
              <td className="whitespace-nowrap px-6 py-4">
                New User Registration
              </td>
              <td className="whitespace-nowrap px-6 py-4">
                new.user@example.com
              </td>
              <td className="whitespace-nowrap px-6 py-4">45 minutes ago</td>
              <td className="whitespace-nowrap px-6 py-4">
                <span className="rounded-full bg-blue-100 px-2 py-1 text-xs font-semibold text-blue-800">
                  New
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div className="md:col-span-1 lg:col-span-1">
          <AuditLogsSummary />
        </div>
      </div>
    </div>
  );
}
