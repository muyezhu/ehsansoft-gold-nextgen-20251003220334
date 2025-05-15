'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle,
  CardDescription,
  CardFooter
} from '@repo/ui/card';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@repo/ui/table';
import { Button } from '@repo/ui/button';
import { Input } from '@repo/ui/input';
import { Spinner } from '@repo/ui/spinner';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@repo/ui/select';
import { Badge } from '@repo/ui/badge';
import { Pagination } from '@repo/ui/pagination';
import { Calendar as CalendarIcon, Search, ShieldAlert, ShieldCheck, Info, ExternalLink, Filter } from 'lucide-react';
import { format } from 'date-fns-jalali';
import { toast } from '@repo/ui/toast';
import { AlertTriangle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@repo/ui/alert';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@repo/ui/dialog';
import { useAuth0 } from '@/hooks/useAuth0';

// Types
interface AuditLog {
  id: string;
  timestamp: string;
  user_id: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  details: any;
  metadata: any;
  ip_address: string | null;
  previous_hash: string | null;
  hash: string;
  user?: {
    id: string;
    name: string;
    email: string;
  } | null;
}

interface AuditLogResponse {
  logs: AuditLog[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
  };
  chainValid?: boolean;
}

export default function AuditLogPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, isLoading: authLoading, hasPermission } = useAuth0();

  // States
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [verifyingChain, setVerifyingChain] = useState(false);
  const [chainValid, setChainValid] = useState<boolean | null>(null);
  const [totalItems, setTotalItems] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [searchQuery, setSearchQuery] = useState('');
  const [resourceTypeFilter, setResourceTypeFilter] = useState<string>('');
  const [actionFilter, setActionFilter] = useState<string>('');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  
  // Resource types and actions for filtering
  const resourceTypes = ['user', 'kyc', 'order', 'wallet', 'withdrawal'];
  const actions = ['view', 'create', 'update', 'delete'];
  
  // Fetch audit logs
  const fetchLogs = async () => {
    setIsLoading(true);
    try {
      const offset = (currentPage - 1) * itemsPerPage;
      
      // Build query parameters
      const params = new URLSearchParams();
      params.append('limit', itemsPerPage.toString());
      params.append('offset', offset.toString());
      
      if (searchQuery) {
        params.append('search', searchQuery);
      }
      
      if (resourceTypeFilter) {
        params.append('resourceType', resourceTypeFilter);
      }
      
      if (actionFilter) {
        params.append('action', actionFilter);
      }
      
      if (startDate) {
        params.append('startDate', startDate);
      }
      
      if (endDate) {
        params.append('endDate', endDate);
      }

      // Try the endpoint from the task requirements first
      let response;
      try {
        response = await fetch(`/api/admin/audit?${params.toString()}`);
        if (!response.ok) {
          throw new Error('Primary endpoint failed');
        }
      } catch (error) {
        // Fall back to the existing endpoint
        console.log('Falling back to legacy audit-logs endpoint');
        response = await fetch(`/api/admin/audit-logs?${params.toString()}`);
        if (!response.ok) {
          throw new Error('Failed to fetch audit logs from both endpoints');
        }
      }
      
      const data: AuditLogResponse = await response.json();
      setLogs(data.logs);
      setTotalItems(data.pagination.total);
      
      // If chain validation was performed
      if (data.chainValid !== undefined) {
        setChainValid(data.chainValid);
        setVerifyingChain(false);
      }
    } catch (error) {
      console.error('Error fetching audit logs:', error);
      toast({
        title: 'خطا',
        description: 'دریافت لاگ‌های ممیزی با خطا مواجه شد',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  // Verify audit log chain
  const verifyChain = async () => {
    setVerifyingChain(true);
    try {
      // Try the endpoint from the task requirements first
      let response;
      try {
        response = await fetch('/api/admin/audit/verify-chain');
        if (!response.ok) {
          throw new Error('Primary endpoint failed');
        }
      } catch (error) {
        // Fall back to the existing endpoint
        console.log('Falling back to legacy verify-chain endpoint');
        response = await fetch('/api/admin/audit-logs/verify-chain');
        if (!response.ok) {
          throw new Error('Failed to verify audit log chain from both endpoints');
        }
      }
      
      const data = await response.json();
      setChainValid(data.valid);
      
      toast({
        title: data.valid ? 'تایید شد' : 'خطا',
        description: data.valid 
          ? 'زنجیره لاگ‌های ممیزی معتبر است' 
          : 'زنجیره لاگ‌های ممیزی نامعتبر است - دستکاری شناسایی شد',
        variant: data.valid ? 'default' : 'destructive',
      });
    } catch (error) {
      console.error('Error verifying audit log chain:', error);
      setChainValid(false);
      toast({
        title: 'خطا',
        description: 'بررسی زنجیره لاگ‌های ممیزی با خطا مواجه شد',
        variant: 'destructive',
      });
    } finally {
      setVerifyingChain(false);
    }
  };
  
  // Handle page change
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };
  
  // Handle search
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1); // Reset to first page
    fetchLogs();
  };
  
  // Handle log details view
  const handleViewDetails = (log: AuditLog) => {
    setSelectedLog(log);
  };
  
  // Format action name for display
  const formatAction = (action: string) => {
    if (action.includes('_')) {
      const [verb, noun] = action.split('_');
      return `${getActionLabel(verb)} ${noun}`;
    }
    return action;
  };
  
  // Get label for action
  const getActionLabel = (action: string) => {
    switch (action) {
      case 'view':
        return 'مشاهده';
      case 'create':
        return 'ایجاد';
      case 'update':
        return 'بروزرسانی';
      case 'delete':
        return 'حذف';
      default:
        return action;
    }
  };
  
  // Get badge for resource type
  const getResourceBadge = (type: string) => {
    switch (type) {
      case 'user':
        return <Badge className="bg-blue-100 text-blue-800">کاربر</Badge>;
      case 'kyc':
        return <Badge className="bg-purple-100 text-purple-800">احراز هویت</Badge>;
      case 'order':
        return <Badge className="bg-amber-100 text-amber-800">سفارش</Badge>;
      case 'wallet':
        return <Badge className="bg-green-100 text-green-800">کیف پول</Badge>;
      case 'withdrawal':
        return <Badge className="bg-red-100 text-red-800">برداشت</Badge>;
      default:
        return <Badge>{type}</Badge>;
    }
  };
  
  // Format timestamp
  const formatTimestamp = (timestamp: string) => {
    try {
      return format(new Date(timestamp), 'yyyy/MM/dd HH:mm:ss');
    } catch (error) {
      return timestamp;
    }
  };
  
  // Effect to fetch logs on initial load and when filters change
  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      fetchLogs();
    }
  }, [authLoading, isAuthenticated, currentPage, itemsPerPage]);
  
  // Access control check
  if (!authLoading && isAuthenticated && !hasPermission('admin:audit')) {
    return (
      <div className="container mx-auto py-8">
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>دسترسی غیر مجاز</AlertTitle>
          <AlertDescription>
            شما مجوز لازم برای دسترسی به این بخش را ندارید.
          </AlertDescription>
        </Alert>
      </div>
    );
  }
  
  return (
    <div className="container mx-auto py-8">
      <div className="flex flex-col space-y-8">
        <div className="flex flex-col md:flex-row justify-between md:items-center space-y-4 md:space-y-0">
          <div>
            <h1 className="text-2xl font-bold">لاگ‌های ممیزی سیستم</h1>
            <p className="text-gray-500">
              مشاهده و بررسی تمام فعالیت‌های ثبت شده در سیستم
            </p>
          </div>
          
          <div className="flex items-center space-x-4">
            <Button
              onClick={verifyChain}
              variant="outline"
              disabled={verifyingChain}
              className="flex items-center space-x-2 ml-4"
            >
              {verifyingChain ? (
                <Spinner className="h-4 w-4 ml-2" />
              ) : (
                <ShieldCheck className="h-4 w-4 ml-2" />
              )}
              <span>بررسی صحت زنجیره</span>
            </Button>
            
            {chainValid !== null && (
              chainValid ? (
                <Badge className="bg-green-100 text-green-800 flex items-center">
                  <ShieldCheck className="h-4 w-4 ml-2" />
                  زنجیره معتبر
                </Badge>
              ) : (
                <Badge className="bg-red-100 text-red-800 flex items-center">
                  <ShieldAlert className="h-4 w-4 ml-2" />
                  زنجیره نامعتبر
                </Badge>
              )
            )}
          </div>
        </div>
        
        {chainValid === false && (
          <Alert variant="destructive">
            <ShieldAlert className="h-4 w-4" />
            <AlertTitle>هشدار امنیتی</AlertTitle>
            <AlertDescription>
              زنجیره لاگ‌های ممیزی نامعتبر است. این ممکن است نشان‌دهنده دستکاری در لاگ‌ها باشد.
              لطفاً با تیم امنیت تماس بگیرید.
            </AlertDescription>
          </Alert>
        )}
        
        <Card>
          <CardHeader>
            <CardTitle>فیلترها</CardTitle>
            <CardDescription>
              جستجو و فیلتر کردن لاگ‌های ممیزی
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSearch} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="text-sm font-medium block mb-1">جستجو</label>
                  <div className="relative">
                    <Search className="absolute right-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="جستجو در لاگ‌ها..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pr-10"
                    />
                  </div>
                </div>
                
                <div>
                  <label className="text-sm font-medium block mb-1">نوع منبع</label>
                  <Select
                    value={resourceTypeFilter}
                    onValueChange={setResourceTypeFilter}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="همه منابع" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">همه منابع</SelectItem>
                      {resourceTypes.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type === 'user' && 'کاربر'}
                          {type === 'kyc' && 'احراز هویت'}
                          {type === 'order' && 'سفارش'}
                          {type === 'wallet' && 'کیف پول'}
                          {type === 'withdrawal' && 'برداشت'}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <label className="text-sm font-medium block mb-1">نوع عملیات</label>
                  <Select
                    value={actionFilter}
                    onValueChange={setActionFilter}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="همه عملیات" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">همه عملیات</SelectItem>
                      {actions.map((action) => (
                        <SelectItem key={action} value={action}>
                          {getActionLabel(action)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <label className="text-sm font-medium block mb-1">تعداد نمایش</label>
                  <Select
                    value={itemsPerPage.toString()}
                    onValueChange={(value) => setItemsPerPage(parseInt(value))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="20 مورد" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="10">10 مورد</SelectItem>
                      <SelectItem value="20">20 مورد</SelectItem>
                      <SelectItem value="50">50 مورد</SelectItem>
                      <SelectItem value="100">100 مورد</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                {/* Date range filters can be added here */}
              </div>
              
              <div className="flex justify-end">
                <Button type="submit" className="flex items-center">
                  <Filter className="h-4 w-4 ml-2" />
                  اعمال فیلتر
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>لاگ‌های ممیزی</CardTitle>
            <CardDescription>
              {totalItems} مورد یافت شد
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center items-center p-8">
                <Spinner />
              </div>
            ) : logs.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                هیچ لاگی یافت نشد.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>زمان</TableHead>
                      <TableHead>کاربر</TableHead>
                      <TableHead>عملیات</TableHead>
                      <TableHead>نوع منبع</TableHead>
                      <TableHead>شناسه منبع</TableHead>
                      <TableHead>آدرس IP</TableHead>
                      <TableHead>جزئیات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {logs.map((log) => (
                      <TableRow key={log.id}>
                        <TableCell className="whitespace-nowrap">
                          {formatTimestamp(log.timestamp)}
                        </TableCell>
                        <TableCell>
                          {log.user_id ? (
                            log.user ? (
                              <span title={log.user_id}>{log.user.name || log.user.email}</span>
                            ) : (
                              <span className="text-xs" title={log.user_id}>
                                {log.user_id.substring(0, 8)}...
                              </span>
                            )
                          ) : (
                            <span className="text-gray-500">سیستم</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {formatAction(log.action)}
                        </TableCell>
                        <TableCell>
                          {getResourceBadge(log.resource_type)}
                        </TableCell>
                        <TableCell>
                          {log.resource_id ? (
                            <span className="text-xs">
                              {log.resource_id.substring(0, 8)}...
                            </span>
                          ) : (
                            '-'
                          )}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {log.ip_address || '-'}
                        </TableCell>
                        <TableCell>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => handleViewDetails(log)}
                            className="h-8 w-8 p-0"
                          >
                            <Info className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
          <CardFooter>
            <div className="w-full flex justify-center mt-4">
              <Pagination
                totalItems={totalItems}
                itemsPerPage={itemsPerPage}
                currentPage={currentPage}
                onPageChange={handlePageChange}
              />
            </div>
          </CardFooter>
        </Card>
      </div>
      
      {/* Log Details Dialog */}
      <Dialog open={!!selectedLog} onOpenChange={(open) => !open && setSelectedLog(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>جزئیات لاگ ممیزی</DialogTitle>
            <DialogDescription>
              اطلاعات کامل رویداد ثبت شده
            </DialogDescription>
          </DialogHeader>
          
          {selectedLog && (
            <div className="space-y-6 mt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="text-sm font-medium text-gray-500">شناسه لاگ</h4>
                  <p className="text-sm mt-1">{selectedLog.id}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-gray-500">زمان</h4>
                  <p className="text-sm mt-1">{formatTimestamp(selectedLog.timestamp)}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-gray-500">کاربر</h4>
                  <p className="text-sm mt-1">
                    {selectedLog.user ? (
                      <span>
                        {selectedLog.user.name || selectedLog.user.email} 
                        <span className="text-gray-400 text-xs ml-2">({selectedLog.user_id})</span>
                      </span>
                    ) : selectedLog.user_id ? (
                      selectedLog.user_id
                    ) : (
                      'سیستم'
                    )}
                  </p>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-gray-500">آدرس IP</h4>
                  <p className="text-sm mt-1">{selectedLog.ip_address || '-'}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-gray-500">عملیات</h4>
                  <p className="text-sm mt-1">{formatAction(selectedLog.action)}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-gray-500">نوع منبع</h4>
                  <p className="text-sm mt-1">{getResourceBadge(selectedLog.resource_type)}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-gray-500">شناسه منبع</h4>
                  <p className="text-sm mt-1">{selectedLog.resource_id || '-'}</p>
                </div>
              </div>
              
              <div>
                <h4 className="text-sm font-medium text-gray-500 mb-2">جزئیات</h4>
                <Card>
                  <CardContent className="p-4">
                    <pre className="text-xs overflow-auto whitespace-pre-wrap bg-gray-50 p-3 rounded">
                      {JSON.stringify(selectedLog.details, null, 2)}
                    </pre>
                  </CardContent>
                </Card>
              </div>
              
              <div>
                <h4 className="text-sm font-medium text-gray-500 mb-2">متادیتا</h4>
                <Card>
                  <CardContent className="p-4">
                    <pre className="text-xs overflow-auto whitespace-pre-wrap bg-gray-50 p-3 rounded">
                      {JSON.stringify(selectedLog.metadata, null, 2)}
                    </pre>
                  </CardContent>
                </Card>
              </div>
              
              <div>
                <h4 className="text-sm font-medium text-gray-500">امضای دیجیتال</h4>
                <div className="mt-2 space-y-2">
                  <div className="flex flex-col">
                    <span className="text-xs text-gray-500">هش قبلی:</span>
                    <code className="text-xs bg-gray-50 p-1 rounded break-all">
                      {selectedLog.previous_hash || 'هش قبلی وجود ندارد (اولین لاگ)'}
                    </code>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs text-gray-500">هش فعلی:</span>
                    <code className="text-xs bg-gray-50 p-1 rounded break-all">
                      {selectedLog.hash}
                    </code>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
} 