import { Metadata } from 'next';
import { RealtimeTransactions } from '@/components/wallet/RealtimeTransactions';
import DashboardLayout from '@/components/layouts/DashboardLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import dynamic from 'next/dynamic';
const TransactionHistory = dynamic(() => import('@/components/wallet/TransactionHistory').then(m => m.TransactionHistory), { ssr: false });

export const metadata: Metadata = {
  title: 'Transactions | MelliGold',
  description: 'Track your transactions in real-time'
};

export default function TransactionsPage() {
  return (
    <DashboardLayout>
      <div className="container mx-auto px-4 py-6">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">Transaction Activity</h1>
        </div>

        <Tabs defaultValue="real-time" className="mb-8">
          <TabsList className="mb-4">
            <TabsTrigger value="real-time">Real-Time Activity</TabsTrigger>
            <TabsTrigger value="history">Transaction History</TabsTrigger>
          </TabsList>
          
          <TabsContent value="real-time">
            <div className="grid gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>About Real-Time Tracking</CardTitle>
                  <CardDescription>
                    This interface shows your transactions as they happen, without needing to refresh the page.
                    New transactions are highlighted, and status changes are reflected immediately.
                  </CardDescription>
                </CardHeader>
              </Card>
              
              <RealtimeTransactions
                title="Live Transactions"
                description="Watch your transactions update in real-time"
                maxItems={15}
              />
            </div>
          </TabsContent>
          
          <TabsContent value="history">
            <Card>
              <CardHeader>
                <CardTitle>Transaction History</CardTitle>
                <CardDescription>
                  A complete history of all your past transactions, searchable and filterable.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <TransactionHistory pageSize={10} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
} 