'use client';

import { useState } from 'react';
import AdminLayout from '../../../components/layout/AdminLayout';
import { DataTable, type Column } from '../../../components/ui/data-table';
import { Badge } from '../../../components/ui/badge';
import { Button } from '../../../components/ui/button';
import { Eye, Bell } from 'lucide-react';
import { formatNumber } from '../../../lib/utils';
import { OrderDetailModal } from '../../../components/admin/OrderDetailModal';
import { useOrders, useApproveOrder, useRejectOrder, usePendingOrdersPolling } from '../../../hooks/useAdminOrders';
import type { Order, OrderFilters } from '../../../types/order';
import { Card, CardContent } from '../../../components/ui/card';

export default function OrdersPage() {
  // State for filters and pagination
  const [filters, setFilters] = useState<OrderFilters>({
    page: 1,
    limit: 10,
  });
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [showModal, setShowModal] = useState(false);

  // Fetch orders with React Query
  const { data, isLoading, error } = useOrders(filters);
  
  // Background polling for new pending orders
  const { data: pendingOrdersData } = usePendingOrdersPolling();
  
  // Mutations for approving and rejecting orders
  const approveOrderMutation = useApproveOrder();
  const rejectOrderMutation = useRejectOrder();

  // Derived state
  const orders = data?.orders || [];
  const totalOrders = data?.total || 0;
  const pendingOrdersCount = pendingOrdersData?.total || 0;

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  const getStatusBadge = (status: Order['status']) => {
    const statusConfig = {
      pending: { text: 'در انتظار تأیید', className: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
      completed: { text: 'تکمیل شده', className: 'bg-green-100 text-green-800 border-green-200' },
      rejected: { text: 'رد شده', className: 'bg-red-100 text-red-800 border-red-200' },
      canceled: { text: 'لغو شده', className: 'bg-gray-100 text-gray-800 border-gray-200' },
    };

    const config = statusConfig[status];
    
    return (
      <Badge className={config.className}>
        {config.text}
      </Badge>
    );
  };

  const handleViewOrder = (order: Order) => {
    setSelectedOrder(order);
    setShowModal(true);
  };

  const handleApproveOrder = async (order: Order) => {
    try {
      await approveOrderMutation.mutateAsync(order.id);
      setShowModal(false);
    } catch (error) {
      console.error('Failed to approve order:', error);
      // Show error notification
    }
  };

  const handleRejectOrder = async (order: Order) => {
    try {
      await rejectOrderMutation.mutateAsync(order.id);
      setShowModal(false);
    } catch (error) {
      console.error('Failed to reject order:', error);
      // Show error notification
    }
  };

  const handleFilterChange = (newFilters: Partial<OrderFilters>) => {
    setFilters(prev => ({
      ...prev,
      ...newFilters,
      // Reset page when filters change
      page: newFilters.status !== prev.status || 
            newFilters.orderType !== prev.orderType ? 
            1 : prev.page,
    }));
  };

  const handlePageChange = (page: number) => {
    setFilters(prev => ({ ...prev, page }));
  };

  const handleSort = (column: string, direction: 'asc' | 'desc') => {
    setFilters(prev => ({
      ...prev,
      sortBy: column as keyof Order,
      sortOrder: direction,
    }));
  };

  const columns: Column<Order>[] = [
    {
      id: 'id',
      header: 'شناسه',
      accessorKey: 'id',
      cell: (row) => <span className="font-mono text-xs">{row.id}</span>,
    },
    {
      id: 'userName',
      header: 'کاربر',
      accessorKey: 'userName',
      sortable: true,
    },
    {
      id: 'orderType',
      header: 'نوع',
      accessorKey: 'orderType',
      cell: (row) => (
        <Badge className={row.orderType === 'buy' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'}>
          {row.orderType === 'buy' ? 'خرید' : 'فروش'}
        </Badge>
      ),
      sortable: true,
    },
    {
      id: 'goldType',
      header: 'نوع طلا',
      accessorKey: 'goldType',
      sortable: true,
    },
    {
      id: 'weight',
      header: 'وزن (گرم)',
      accessorKey: 'weight',
      cell: (row) => formatNumber(row.weight),
      sortable: true,
    },
    {
      id: 'amount',
      header: 'مبلغ (تومان)',
      accessorKey: 'amount',
      cell: (row) => `${formatNumber(row.amount)}`,
      sortable: true,
    },
    {
      id: 'status',
      header: 'وضعیت',
      accessorKey: 'status',
      cell: (row) => getStatusBadge(row.status),
      sortable: true,
    },
    {
      id: 'createdAt',
      header: 'تاریخ',
      accessorKey: 'createdAt',
      cell: (row) => formatDate(row.createdAt),
      sortable: true,
    },
    {
      id: 'actions',
      header: 'عملیات',
      accessorKey: 'id',
      cell: (row) => (
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={() => handleViewOrder(row)}
        >
          <Eye className="h-4 w-4 mr-1" />
          مشاهده
        </Button>
      ),
    },
  ];

  return (
    <AdminLayout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold">مدیریت سفارشات</h1>
        <p className="text-gray-500 mt-1">مشاهده و مدیریت سفارشات کاربران</p>
      </div>

      {/* Status filters */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card 
          className={`cursor-pointer ${filters.status === undefined ? 'border-blue-500 bg-blue-50' : ''}`}
          onClick={() => handleFilterChange({ status: undefined })}
        >
          <CardContent className="flex flex-col items-center justify-center p-4">
            <span className="text-2xl font-bold">{totalOrders}</span>
            <span className="text-sm text-gray-500">همه سفارشات</span>
          </CardContent>
        </Card>
        
        <Card 
          className={`cursor-pointer ${filters.status === 'pending' ? 'border-yellow-500 bg-yellow-50' : ''}`}
          onClick={() => handleFilterChange({ status: 'pending' })}
        >
          <CardContent className="flex flex-col items-center justify-center p-4">
            <div className="flex items-center">
              <span className="text-2xl font-bold">{pendingOrdersCount}</span>
              {pendingOrdersCount > 0 && (
                <Bell className="h-4 w-4 ml-2 text-yellow-500" />
              )}
            </div>
            <span className="text-sm text-gray-500">در انتظار تأیید</span>
          </CardContent>
        </Card>
        
        <Card 
          className={`cursor-pointer ${filters.status === 'completed' ? 'border-green-500 bg-green-50' : ''}`}
          onClick={() => handleFilterChange({ status: 'completed' })}
        >
          <CardContent className="flex flex-col items-center justify-center p-4">
            <span className="text-2xl font-bold">
              {data?.orders.filter(o => o.status === 'completed').length || 0}
            </span>
            <span className="text-sm text-gray-500">تکمیل شده</span>
          </CardContent>
        </Card>
        
        <Card 
          className={`cursor-pointer ${filters.status === 'rejected' ? 'border-red-500 bg-red-50' : ''}`}
          onClick={() => handleFilterChange({ status: 'rejected' })}
        >
          <CardContent className="flex flex-col items-center justify-center p-4">
            <span className="text-2xl font-bold">
              {data?.orders.filter(o => o.status === 'rejected').length || 0}
            </span>
            <span className="text-sm text-gray-500">رد شده</span>
          </CardContent>
        </Card>
      </div>

      {/* Order type filters */}
      <div className="flex mb-6 space-x-2">
        <Button 
          variant={filters.orderType === undefined ? 'default' : 'outline'}
          size="sm"
          onClick={() => handleFilterChange({ orderType: undefined })}
        >
          همه
        </Button>
        <Button 
          variant={filters.orderType === 'buy' ? 'default' : 'outline'}
          size="sm"
          onClick={() => handleFilterChange({ orderType: 'buy' })}
        >
          خرید
        </Button>
        <Button 
          variant={filters.orderType === 'sell' ? 'default' : 'outline'}
          size="sm"
          onClick={() => handleFilterChange({ orderType: 'sell' })}
        >
          فروش
        </Button>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <DataTable 
          columns={columns} 
          data={orders} 
          isLoading={isLoading} 
          noResultsMessage="هیچ سفارشی یافت نشد"
          onRowClick={handleViewOrder}
        />
      </div>

      {showModal && (
        <OrderDetailModal 
          order={selectedOrder} 
          onClose={() => setShowModal(false)}
          onApprove={handleApproveOrder}
          onReject={handleRejectOrder}
        />
      )}
    </AdminLayout>
  );
} 