'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, Plus, Trash2, ArrowLeft, RefreshCw } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { toast } from '@/components/ui/use-toast';
import { CreatePriceAlertForm } from '@/components/price-alerts/CreatePriceAlertForm';
import { PriceAlertProvider, usePriceAlerts, PriceAlert } from '@/contexts/PriceAlertContext';
import { formatNumber } from '@/lib/utils';
import { format } from 'date-fns-jalali';

// Component to display a single price alert
function PriceAlertItem({ alert }: { alert: PriceAlert }) {
  const { deleteAlert, updateAlert } = usePriceAlerts();
  const [isDeleting, setIsDeleting] = useState(false);
  
  // Get condition display text
  const getConditionText = (condition: string) => {
    switch (condition) {
      case 'ABOVE':
        return 'بالاتر از';
      case 'BELOW':
        return 'پایین‌تر از';
      case 'PERCENT_CHANGE_UP':
        return 'افزایش درصدی';
      case 'PERCENT_CHANGE_DOWN':
        return 'کاهش درصدی';
      default:
        return condition;
    }
  };
  
  // Get status badge color
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return <Badge className="bg-green-100 text-green-800">فعال</Badge>;
      case 'TRIGGERED':
        return <Badge className="bg-blue-100 text-blue-800">اجرا شده</Badge>;
      case 'EXPIRED':
        return <Badge className="bg-amber-100 text-amber-800">منقضی شده</Badge>;
      case 'DELETED':
        return <Badge className="bg-red-100 text-red-800">حذف شده</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };
  
  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const success = await deleteAlert(alert.id);
      if (success) {
        toast({
          title: 'هشدار حذف شد',
          description: 'هشدار قیمت با موفقیت حذف شد',
        });
      }
    } catch (error: unknown) {
      console.error('Error deleting alert:', error);
      toast({
        title: 'خطا',
        description: 'خطا در حذف هشدار قیمت',
        variant: 'destructive',
      });
    } finally {
      setIsDeleting(false);
    }
  };
  
  return (
    <TableRow>
      <TableCell className="font-medium">
        {alert.asset === 'GOLD' ? 'طلا (گرم)' : alert.asset}
      </TableCell>
      <TableCell>{getConditionText(alert.condition)}</TableCell>
      <TableCell className="text-left">
        {formatNumber(alert.targetPrice)} تومان
        {alert.percentThreshold && ` (${alert.percentThreshold}٪)`}
      </TableCell>
      <TableCell>{getStatusBadge(alert.status)}</TableCell>
      <TableCell>
        {alert.lastTriggered
          ? format(new Date(alert.lastTriggered), 'yyyy/MM/dd HH:mm')
          : '-'}
      </TableCell>
      <TableCell>
        <Button
          variant="ghost"
          size="icon"
          onClick={handleDelete}
          disabled={isDeleting}
        >
          <Trash2 className="h-4 w-4 text-red-500" />
          <span className="sr-only">حذف</span>
        </Button>
      </TableCell>
    </TableRow>
  );
}

// Main price alerts page component
function PriceAlertsPage() {
  const { alerts, isLoading, error, refreshAlerts, deleteAllAlerts } = usePriceAlerts();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const router = useRouter();
  
  // Refresh alerts
  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refreshAlerts();
      toast({
        title: 'به‌روزرسانی',
        description: 'لیست هشدارها به‌روزرسانی شد',
      });
    } catch (err: unknown) {
      console.error('Error refreshing alerts:', err);
    } finally {
      setIsRefreshing(false);
    }
  };
  
  // Delete all alerts
  const handleDeleteAll = async () => {
    try {
      const success = await deleteAllAlerts();
      if (success) {
        toast({
          title: 'همه هشدارها حذف شدند',
          description: 'تمام هشدارهای قیمت با موفقیت حذف شدند',
        });
        setDeleteDialogOpen(false);
      }
    } catch (error: unknown) {
      console.error('Error deleting all alerts:', error);
      toast({
        title: 'خطا',
        description: 'خطا در حذف هشدارهای قیمت',
        variant: 'destructive',
      });
    }
  };
  
  // Filter alerts by status
  const activeAlerts = alerts.filter((alert) => alert.status === 'ACTIVE');
  const triggeredAlerts = alerts.filter((alert) => alert.status === 'TRIGGERED');
  const expiredAlerts = alerts.filter(
    (alert) => alert.status === 'EXPIRED' || alert.status === 'DELETED'
  );
  
  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.back()}
            className="mr-4"
          >
            <ArrowLeft className="h-4 w-4 ml-2" />
            بازگشت
          </Button>
          <h1 className="text-2xl font-bold">هشدارهای قیمت</h1>
        </div>
        <div className="flex space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="ml-2"
          >
            <RefreshCw className={`h-4 w-4 ml-2 ${isRefreshing ? 'animate-spin' : ''}`} />
            به‌روزرسانی
          </Button>
          <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="ml-2">
                <Plus className="h-4 w-4 ml-2" />
                ایجاد هشدار جدید
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>ایجاد هشدار قیمت جدید</DialogTitle>
                <DialogDescription>
                  هشداری برای تغییرات قیمت طلا ایجاد کنید
                </DialogDescription>
              </DialogHeader>
              <CreatePriceAlertForm 
                onSuccess={() => setCreateDialogOpen(false)} 
                currentPrice={3500000} // Example price
              />
            </DialogContent>
          </Dialog>
          {alerts.length > 0 && (
            <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="destructive" size="sm">
                  <Trash2 className="h-4 w-4 ml-2" />
                  حذف همه
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>حذف همه هشدارها</DialogTitle>
                  <DialogDescription>
                    آیا از حذف تمام هشدارهای قیمت اطمینان دارید؟ این عمل غیرقابل بازگشت است.
                  </DialogDescription>
                </DialogHeader>
                <div className="flex justify-end space-x-2 mt-4">
                  <Button
                    variant="outline"
                    onClick={() => setDeleteDialogOpen(false)}
                    className="ml-2"
                  >
                    انصراف
                  </Button>
                  <Button variant="destructive" onClick={handleDeleteAll}>
                    حذف همه
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>
      
      <Separator />
      
      {isLoading ? (
        <div className="flex justify-center p-8">
          <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : error ? (
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-red-500">خطا در دریافت هشدارها: {error.message}</p>
            <Button
              variant="outline"
              onClick={handleRefresh}
              className="mt-4"
            >
              تلاش مجدد
            </Button>
          </CardContent>
        </Card>
      ) : alerts.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <Bell className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">هیچ هشداری تنظیم نشده است</h3>
            <p className="text-muted-foreground mb-4">
              با ایجاد هشدار قیمت، از تغییرات قیمت طلا مطلع شوید
            </p>
            <Button onClick={() => setCreateDialogOpen(true)}>
              <Plus className="h-4 w-4 ml-2" />
              ایجاد هشدار جدید
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Tabs defaultValue="active" className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-4">
            <TabsTrigger value="active">
              فعال ({activeAlerts.length})
            </TabsTrigger>
            <TabsTrigger value="triggered">
              اجرا شده ({triggeredAlerts.length})
            </TabsTrigger>
            <TabsTrigger value="expired">
              منقضی شده ({expiredAlerts.length})
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="active">
            <Card>
              <CardHeader>
                <CardTitle>هشدارهای فعال</CardTitle>
                <CardDescription>
                  هشدارهایی که در حال حاضر فعال هستند و در صورت برآورده شدن شرایط، اجرا می‌شوند
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>دارایی</TableHead>
                      <TableHead>شرط</TableHead>
                      <TableHead>قیمت هدف</TableHead>
                      <TableHead>وضعیت</TableHead>
                      <TableHead>آخرین اجرا</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {activeAlerts.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-4">
                          هیچ هشدار فعالی وجود ندارد
                        </TableCell>
                      </TableRow>
                    ) : (
                      activeAlerts.map((alert) => (
                        <PriceAlertItem key={alert.id} alert={alert} />
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="triggered">
            <Card>
              <CardHeader>
                <CardTitle>هشدارهای اجرا شده</CardTitle>
                <CardDescription>
                  هشدارهایی که شرایط آنها برآورده شده و اجرا شده‌اند
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>دارایی</TableHead>
                      <TableHead>شرط</TableHead>
                      <TableHead>قیمت هدف</TableHead>
                      <TableHead>وضعیت</TableHead>
                      <TableHead>آخرین اجرا</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {triggeredAlerts.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-4">
                          هیچ هشدار اجرا شده‌ای وجود ندارد
                        </TableCell>
                      </TableRow>
                    ) : (
                      triggeredAlerts.map((alert) => (
                        <PriceAlertItem key={alert.id} alert={alert} />
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="expired">
            <Card>
              <CardHeader>
                <CardTitle>هشدارهای منقضی شده</CardTitle>
                <CardDescription>
                  هشدارهایی که منقضی یا حذف شده‌اند
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>دارایی</TableHead>
                      <TableHead>شرط</TableHead>
                      <TableHead>قیمت هدف</TableHead>
                      <TableHead>وضعیت</TableHead>
                      <TableHead>آخرین اجرا</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {expiredAlerts.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-4">
                          هیچ هشدار منقضی شده‌ای وجود ندارد
                        </TableCell>
                      </TableRow>
                    ) : (
                      expiredAlerts.map((alert) => (
                        <PriceAlertItem key={alert.id} alert={alert} />
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}

// Wrap the page with the PriceAlertProvider
export default function PriceAlertsPageWithProvider() {
  return (
    <PriceAlertProvider>
      <PriceAlertsPage />
    </PriceAlertProvider>
  );
} 