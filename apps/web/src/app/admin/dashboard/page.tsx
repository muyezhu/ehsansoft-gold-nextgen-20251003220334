import { Metadata } from 'next';
import { TradingControlCard } from '@/components/admin/TradingControlCard';
import { TradingAuditLogCard } from '@/components/admin/TradingAuditLogCard';

export const metadata: Metadata = {
  title: 'Admin Dashboard | MelliGold',
  description: 'Admin control panel for MelliGold platform',
};

export default function AdminDashboardPage() {
  return (
    <div className="container mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Admin Dashboard</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {/* Trading Control Card */}
        <TradingControlCard className="shadow-md" />
        
        {/* Add more admin cards here */}
      </div>
      
      {/* Trading Audit Log Card (spans full width) */}
      <div className="mt-8">
        <TradingAuditLogCard className="shadow-md" />
      </div>
    </div>
  );
} 