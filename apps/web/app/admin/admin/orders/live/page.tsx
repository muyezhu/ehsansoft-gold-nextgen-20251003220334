import { Metadata } from 'next';
import { LiveOrdersClient } from './live-orders-client';

export const metadata: Metadata = {
  title: 'Live Order Feed | Admin Dashboard',
  description: 'Monitor real-time order activity',
};

export default function LiveOrdersPage() {
  return <LiveOrdersClient />;
} 