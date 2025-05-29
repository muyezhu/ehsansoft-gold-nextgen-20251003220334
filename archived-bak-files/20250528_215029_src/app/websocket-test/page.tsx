'use client';

import React from 'react';
import { PriceUpdatesExample } from '../../components/PriceUpdatesExample';
import { NotificationsExample } from '../../components/NotificationsExample';
import { OrderUpdatesExample } from '../../components/OrderUpdatesExample';

export default function WebSocketTestPage() {
  return (
    <div className="space-y-8 py-4">
      <div>
        <h1 className="text-2xl font-bold mb-6">WebSocket Test Page</h1>
        <p className="text-gray-600 mb-8">
          This page demonstrates various WebSocket components and their capabilities.
          Connect to the server to receive real-time updates.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Price Updates Section */}
        <div>
          <h2 className="text-xl font-semibold mb-4">Price Updates</h2>
          <PriceUpdatesExample />
        </div>

        {/* Notifications Section */}
        <div>
          <h2 className="text-xl font-semibold mb-4">Notifications</h2>
          <NotificationsExample />
        </div>

        {/* Order Updates Section */}
        <div className="md:col-span-2">
          <h2 className="text-xl font-semibold mb-4">Order Updates</h2>
          <OrderUpdatesExample />
        </div>
      </div>
      
      <div className="mt-8 p-4 bg-gray-50 rounded-md border border-gray-200">
        <h2 className="text-lg font-semibold mb-2">About WebSockets</h2>
        <p className="text-gray-600">
          WebSockets provide a persistent connection between client and server, allowing for real-time 
          data transfer in both directions. This is essential for applications like trading platforms
          that require instant updates on prices, orders, and notifications.
        </p>
        <div className="mt-4">
          <h3 className="font-medium mb-2">Available Endpoints:</h3>
          <ul className="list-disc list-inside space-y-2 text-gray-600">
            <li><code className="bg-gray-100 px-2 py-1 rounded">/ws/prices</code> - Public endpoint for real-time price updates</li>
            <li><code className="bg-gray-100 px-2 py-1 rounded">/ws/notifications</code> - Authenticated endpoint for user notifications</li>
            <li><code className="bg-gray-100 px-2 py-1 rounded">/ws/orders</code> - Authenticated endpoint for order updates</li>
            <li><code className="bg-gray-100 px-2 py-1 rounded">/ws/system</code> - Admin-only endpoint for system events</li>
          </ul>
        </div>
      </div>
    </div>
  );
} 