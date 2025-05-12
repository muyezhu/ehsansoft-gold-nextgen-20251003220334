"use client";

import { useState, useEffect } from 'react';
import { 
  CheckCircle, 
  XCircle, 
  Search, 
  Filter, 
  MoreHorizontal,
  Clock,
  LineChart,
  Download,
  Calendar,
  ArrowUpDown
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { format } from 'date-fns';

// Mock order data
const MOCK_ORDERS = [
  {
    id: 'ORD-1001',
    userId: '1',
    userName: 'Ali Rezaei',
    type: 'buy',
    amount: 5.0, // grams
    price: 25000000, // IRR per gram
    totalValue: 125000000, // IRR
    status: 'completed',
    createdAt: '2023-05-12T09:45:00Z',
    completedAt: '2023-05-12T09:46:30Z'
  },
  {
    id: 'ORD-1002',
    userId: '2',
    userName: 'Sara Mohammadi',
    type: 'sell',
    amount: 2.5, // grams
    price: 24800000, // IRR per gram
    totalValue: 62000000, // IRR
    status: 'completed',
    createdAt: '2023-05-12T10:30:00Z',
    completedAt: '2023-05-12T10:31:45Z'
  },
  {
    id: 'ORD-1003',
    userId: '3',
    userName: 'Mohammad Ahmadi',
    type: 'buy',
    amount: 10.0, // grams
    price: 25100000, // IRR per gram
    totalValue: 251000000, // IRR
    status: 'pending',
    createdAt: '2023-05-12T11:15:00Z',
    completedAt: null
  },
  {
    id: 'ORD-1004',
    userId: '4',
    userName: 'Zahra Karimi',
    type: 'sell',
    amount: 8.25, // grams
    price: 25050000, // IRR per gram
    totalValue: 206662500, // IRR
    status: 'cancelled',
    createdAt: '2023-05-12T12:00:00Z',
    completedAt: null
  },
  {
    id: 'ORD-1005',
    userId: '5',
    userName: 'Reza Hosseini',
    type: 'buy',
    amount: 3.75, // grams
    price: 25200000, // IRR per gram
    totalValue: 94500000, // IRR
    status: 'completed',
    createdAt: '2023-05-12T13:30:00Z',
    completedAt: '2023-05-12T13:31:20Z'
  },
  {
    id: 'ORD-1006',
    userId: '6',
    userName: 'Fatima Jafari',
    type: 'buy',
    amount: 1.5, // grams
    price: 25150000, // IRR per gram
    totalValue: 37725000, // IRR
    status: 'pending',
    createdAt: '2023-05-12T14:45:00Z',
    completedAt: null
  },
  {
    id: 'ORD-1007',
    userId: '7',
    userName: 'Amir Rasooli',
    type: 'sell',
    amount: 6.0, // grams
    price: 25100000, // IRR per gram
    totalValue: 150600000, // IRR
    status: 'processing',
    createdAt: '2023-05-12T15:20:00Z',
    completedAt: null
  },
  {
    id: 'ORD-1008',
    userId: '8',
    userName: 'Maryam Najafi',
    type: 'buy',
    amount: 4.25, // grams
    price: 25250000, // IRR per gram
    totalValue: 107312500, // IRR
    status: 'completed',
    createdAt: '2023-05-12T16:10:00Z',
    completedAt: '2023-05-12T16:11:50Z'
  }
];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState(MOCK_ORDERS);
  const [filteredOrders, setFilteredOrders] = useState(MOCK_ORDERS);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateRange, setDateRange] = useState({ from: undefined, to: undefined });
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [sortField, setSortField] = useState('createdAt');
  const [sortDirection, setSortDirection] = useState('desc');
  
  const ordersPerPage = 5;

  // Apply filters and sorting
  useEffect(() => {
    setIsLoading(true);
    
    let result = [...orders];
    
    // Search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(order => 
        order.id.toLowerCase().includes(term) || 
        order.userName.toLowerCase().includes(term)
      );
    }
    
    // Type filter
    if (typeFilter !== 'all') {
      result = result.filter(order => order.type === typeFilter);
    }
    
    // Status filter
    if (statusFilter !== 'all') {
      result = result.filter(order => order.status === statusFilter);
    }
    
    // Date range filter
    if (dateRange.from) {
      const fromDate = new Date(dateRange.from);
      fromDate.setHours(0, 0, 0, 0);
      
      result = result.filter(order => {
        const orderDate = new Date(order.createdAt);
        return orderDate >= fromDate;
      });
    }
    
    if (dateRange.to) {
      const toDate = new Date(dateRange.to);
      toDate.setHours(23, 59, 59, 999);
      
      result = result.filter(order => {
        const orderDate = new Date(order.createdAt);
        return orderDate <= toDate;
      });
    }
    
    // Sorting
    result.sort((a, b) => {
      let aValue = a[sortField];
      let bValue = b[sortField];
      
      // Handle dates
      if (typeof aValue === 'string' && (aValue.includes('T') || aValue.includes('-'))) {
        aValue = new Date(aValue).getTime();
        bValue = new Date(bValue).getTime();
      }
      
      // Handle string comparison
      if (typeof aValue === 'string') {
        return sortDirection === 'asc' 
          ? aValue.localeCompare(bValue)
          : bValue.localeCompare(aValue);
      }
      
      // Handle numeric comparison
      return sortDirection === 'asc' ? aValue - bValue : bValue - aValue;
    });

    setFilteredOrders(result);
    setCurrentPage(1);
    
    // Simulate API latency
    setTimeout(() => {
      setIsLoading(false);
    }, 300);
  }, [orders, searchTerm, typeFilter, statusFilter, dateRange, sortField, sortDirection]);
  
  // Pagination calculation
  const totalPages = Math.ceil(filteredOrders.length / ordersPerPage);
  const indexOfLastOrder = currentPage * ordersPerPage;
  const indexOfFirstOrder = indexOfLastOrder - ordersPerPage;
  const currentOrders = filteredOrders.slice(indexOfFirstOrder, indexOfLastOrder);
  
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('fa-IR', {
      style: 'currency',
      currency: 'IRR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return format(new Date(dateString), 'PPpp');
  };
  
  const getStatusBadge = (status) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-200">Completed</Badge>;
      case 'pending':
        return <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-200">Pending</Badge>;
      case 'processing':
        return <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-200">Processing</Badge>;
      case 'cancelled':
        return <Badge className="bg-red-100 text-red-800 hover:bg-red-200">Cancelled</Badge>;
      default:
        return <Badge className="bg-gray-100 text-gray-800 hover:bg-gray-200">{status}</Badge>;
    }
  };
  
  const getTypeBadge = (type) => {
    switch (type) {
      case 'buy':
        return <Badge className="bg-indigo-100 text-indigo-800 hover:bg-indigo-200">Buy</Badge>;
      case 'sell':
        return <Badge className="bg-purple-100 text-purple-800 hover:bg-purple-200">Sell</Badge>;
      default:
        return <Badge className="bg-gray-100 text-gray-800 hover:bg-gray-200">{type}</Badge>;
    }
  };
  
  const openOrderDetails = (order) => {
    setSelectedOrder(order);
    setIsDetailModalOpen(true);
  };
  
  const toggleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };
  
  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Order Management</h1>
        <div className="flex gap-2">
          <Button variant="outline" className="flex items-center gap-2">
            <LineChart className="h-4 w-4" />
            Trade Statistics
          </Button>
          <Button variant="outline" className="flex items-center gap-2">
            <Download className="h-4 w-4" />
            Export Orders
          </Button>
        </div>
      </div>
      
      {/* Filters */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
              <Input
                type="text"
                placeholder="Search orders..."
                className="pl-9"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            <div>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Order Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="buy">Buy</SelectItem>
                  <SelectItem value="sell">Sell</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Order Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="processing">Processing</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start text-left font-normal flex items-center">
                    <Calendar className="mr-2 h-4 w-4" />
                    {dateRange.from ? (
                      dateRange.to ? (
                        <>
                          {format(dateRange.from, 'LLL dd, y')} - {format(dateRange.to, 'LLL dd, y')}
                        </>
                      ) : (
                        format(dateRange.from, 'LLL dd, y')
                      )
                    ) : (
                      <span>Date range</span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <CalendarComponent
                    initialFocus
                    mode="range"
                    defaultMonth={dateRange.from}
                    selected={dateRange}
                    onSelect={setDateRange}
                    numberOfMonths={2}
                  />
                </PopoverContent>
              </Popover>
            </div>
            
            <Button variant="outline" className="flex items-center gap-2" onClick={() => {
              setSearchTerm('');
              setTypeFilter('all');
              setStatusFilter('all');
              setDateRange({ from: undefined, to: undefined });
            }}>
              <XCircle className="h-4 w-4" />
              Clear Filters
            </Button>
          </div>
        </CardContent>
      </Card>
      
      {/* Orders Table */}
      <Card>
        <CardHeader>
          <CardTitle>Orders ({filteredOrders.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center items-center h-48">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No orders found matching your filters
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3 font-medium">
                      <button 
                        className="flex items-center"
                        onClick={() => toggleSort('id')}
                      >
                        Order ID
                        <ArrowUpDown className="ml-1 h-4 w-4" />
                      </button>
                    </th>
                    <th className="text-left p-3 font-medium">
                      <button 
                        className="flex items-center"
                        onClick={() => toggleSort('userName')}
                      >
                        User
                        <ArrowUpDown className="ml-1 h-4 w-4" />
                      </button>
                    </th>
                    <th className="text-left p-3 font-medium">Type</th>
                    <th className="text-left p-3 font-medium">
                      <button 
                        className="flex items-center"
                        onClick={() => toggleSort('amount')}
                      >
                        Amount
                        <ArrowUpDown className="ml-1 h-4 w-4" />
                      </button>
                    </th>
                    <th className="text-left p-3 font-medium">
                      <button 
                        className="flex items-center"
                        onClick={() => toggleSort('totalValue')}
                      >
                        Value
                        <ArrowUpDown className="ml-1 h-4 w-4" />
                      </button>
                    </th>
                    <th className="text-left p-3 font-medium">Status</th>
                    <th className="text-left p-3 font-medium">
                      <button 
                        className="flex items-center"
                        onClick={() => toggleSort('createdAt')}
                      >
                        Date
                        <ArrowUpDown className="ml-1 h-4 w-4" />
                      </button>
                    </th>
                    <th className="text-right p-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {currentOrders.map((order) => (
                    <tr key={order.id} className="border-b hover:bg-gray-50">
                      <td className="p-3 font-medium">{order.id}</td>
                      <td className="p-3">{order.userName}</td>
                      <td className="p-3">{getTypeBadge(order.type)}</td>
                      <td className="p-3">{order.amount.toFixed(2)} g</td>
                      <td className="p-3">{formatCurrency(order.totalValue)}</td>
                      <td className="p-3">{getStatusBadge(order.status)}</td>
                      <td className="p-3 text-sm">{formatDate(order.createdAt)}</td>
                      <td className="p-3 text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => openOrderDetails(order)}>
                              View Details
                            </DropdownMenuItem>
                            {order.status === 'pending' && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem className="text-green-600">
                                  <CheckCircle className="h-4 w-4 mr-2" />
                                  Approve Order
                                </DropdownMenuItem>
                                <DropdownMenuItem className="text-red-600">
                                  <XCircle className="h-4 w-4 mr-2" />
                                  Reject Order
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          
          {/* Pagination */}
          {filteredOrders.length > 0 && (
            <Pagination className="mt-6">
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious 
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                  />
                </PaginationItem>
                
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter(page => {
                    // Show the first page, last page, and pages around current page
                    return page === 1 || 
                           page === totalPages || 
                           (page >= currentPage - 1 && page <= currentPage + 1);
                  })
                  .map((page, index, array) => {
                    // Show ellipsis when there are gaps
                    if (index > 0 && array[index - 1] !== page - 1) {
                      return (
                        <PaginationItem key={`ellipsis-${page}`}>
                          <PaginationEllipsis />
                        </PaginationItem>
                      );
                    }
                    
                    return (
                      <PaginationItem key={page}>
                        <PaginationLink
                          isActive={page === currentPage}
                          onClick={() => setCurrentPage(page)}
                        >
                          {page}
                        </PaginationLink>
                      </PaginationItem>
                    );
                  })}
                
                <PaginationItem>
                  <PaginationNext 
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages || totalPages === 0}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          )}
        </CardContent>
      </Card>
      
      {/* Order Detail Modal */}
      <Dialog open={isDetailModalOpen} onOpenChange={setIsDetailModalOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Order Details</DialogTitle>
            <DialogDescription>
              Detailed information about the selected order
            </DialogDescription>
          </DialogHeader>
          
          {selectedOrder && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
              <div>
                <h3 className="text-lg font-medium mb-4">Order Information</h3>
                <div className="space-y-3">
                  <div>
                    <div className="text-sm text-gray-500">Order ID</div>
                    <div className="font-medium">{selectedOrder.id}</div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-500">Order Type</div>
                    <div className="font-medium capitalize">{selectedOrder.type}</div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-500">Gold Amount</div>
                    <div className="font-medium">{selectedOrder.amount.toFixed(2)} grams</div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-500">Price per Gram</div>
                    <div className="font-medium">{formatCurrency(selectedOrder.price)}</div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-500">Total Value</div>
                    <div className="font-medium text-lg">{formatCurrency(selectedOrder.totalValue)}</div>
                  </div>
                </div>
              </div>
              
              <div>
                <h3 className="text-lg font-medium mb-4">Status & Timestamps</h3>
                <div className="space-y-3">
                  <div>
                    <div className="text-sm text-gray-500">Status</div>
                    <div className="font-medium">{getStatusBadge(selectedOrder.status)}</div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-500">Created At</div>
                    <div className="font-medium">{formatDate(selectedOrder.createdAt)}</div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-500">Completed At</div>
                    <div className="font-medium">
                      {selectedOrder.completedAt ? formatDate(selectedOrder.completedAt) : '-'}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-500">Customer</div>
                    <div className="font-medium">{selectedOrder.userName}</div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-500">Customer ID</div>
                    <div className="font-medium">{selectedOrder.userId}</div>
                  </div>
                </div>
                
                {selectedOrder.status === 'pending' && (
                  <div className="mt-6 space-y-2">
                    <Button className="w-full bg-green-600 hover:bg-green-700">
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Approve Order
                    </Button>
                    <Button variant="outline" className="w-full text-red-600 border-red-200 hover:bg-red-50">
                      <XCircle className="h-4 w-4 mr-2" />
                      Reject Order
                    </Button>
                  </div>
                )}
                
                {selectedOrder.status === 'processing' && (
                  <div className="mt-6">
                    <Button className="w-full bg-blue-600 hover:bg-blue-700">
                      <Clock className="h-4 w-4 mr-2" />
                      Mark as Completed
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
} 