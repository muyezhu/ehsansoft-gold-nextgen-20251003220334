"use client";

import { useState } from "react";

export default function OrdersPage() {
  const [filterStatus, setFilterStatus] = useState("all");

  return (
    <div className="rounded-lg bg-white p-6 shadow-md">
      <h1 className="mb-6 text-2xl font-bold">Order Management</h1>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            placeholder="Search orders..."
            className="rounded-md border border-gray-300 px-4 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
          />
          <div className="flex gap-2">
            <button
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${filterStatus === "all" ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-800"}`}
              onClick={() => setFilterStatus("all")}
            >
              All
            </button>
            <button
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${filterStatus === "pending" ? "bg-yellow-600 text-white" : "bg-gray-100 text-gray-800"}`}
              onClick={() => setFilterStatus("pending")}
            >
              Pending
            </button>
            <button
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${filterStatus === "completed" ? "bg-green-600 text-white" : "bg-gray-100 text-gray-800"}`}
              onClick={() => setFilterStatus("completed")}
            >
              Completed
            </button>
            <button
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${filterStatus === "rejected" ? "bg-red-600 text-white" : "bg-gray-100 text-gray-800"}`}
              onClick={() => setFilterStatus("rejected")}
            >
              Rejected
            </button>
          </div>
        </div>
        <button className="rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700">
          Export
        </button>
      </div>

      <div className="overflow-hidden rounded-lg border border-gray-200">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                Order ID
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                Customer
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                Amount
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                Date
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 bg-white">
            {[1, 2, 3, 4, 5].map((order, i) => (
              <tr key={i}>
                <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-blue-600">
                  ORD-{10000 + i}
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900">
                  Customer {i + 1}
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900">
                  ${(100 * (i + 1) * 3.5).toFixed(2)}
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900">
                  {new Date(2023, 0, i + 1).toLocaleDateString()}
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm">
                  <span
                    className={`rounded-full px-2 py-1 text-xs font-semibold ${
                      i % 3 === 0
                        ? "bg-green-100 text-green-800"
                        : i % 3 === 1
                          ? "bg-yellow-100 text-yellow-800"
                          : "bg-red-100 text-red-800"
                    }`}
                  >
                    {i % 3 === 0
                      ? "Completed"
                      : i % 3 === 1
                        ? "Pending"
                        : "Rejected"}
                  </span>
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm">
                  <button className="mr-2 rounded bg-blue-100 px-2 py-1 text-xs font-semibold text-blue-800 hover:bg-blue-200">
                    View
                  </button>
                  {i % 3 === 1 && (
                    <>
                      <button className="mr-2 rounded bg-green-100 px-2 py-1 text-xs font-semibold text-green-800 hover:bg-green-200">
                        Approve
                      </button>
                      <button className="rounded bg-red-100 px-2 py-1 text-xs font-semibold text-red-800 hover:bg-red-200">
                        Reject
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between">
        <p className="text-sm text-gray-500">Showing 1 to 5 of 50 orders</p>
        <div className="flex gap-2">
          <button className="rounded-md border border-gray-300 px-3 py-1 text-sm hover:bg-gray-50">
            Previous
          </button>
          <button className="rounded-md bg-blue-100 px-3 py-1 text-sm text-blue-800">
            1
          </button>
          <button className="rounded-md border border-gray-300 px-3 py-1 text-sm hover:bg-gray-50">
            2
          </button>
          <button className="rounded-md border border-gray-300 px-3 py-1 text-sm hover:bg-gray-50">
            3
          </button>
          <button className="rounded-md border border-gray-300 px-3 py-1 text-sm hover:bg-gray-50">
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
