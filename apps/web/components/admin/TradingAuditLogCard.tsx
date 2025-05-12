import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/components/ui/use-toast';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, ArrowDownIcon, ArrowUpIcon, Calendar, User, Info, AlertTriangle, RefreshCw, Shield } from 'lucide-react';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';

interface AuditLogItem {
  id: string;
  action: string;
  timestamp: string;
  admin_id: string;
  admin_email?: string;
  reason?: string;
  restriction_level?: string;
  auto_resume_at?: string;
}

interface AuditLogResponse {
  logs: AuditLogItem[];
  total: number;
}

export function TradingAuditLogCard({ className }: { className?: string }) {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [page, setPage] = useState<number>(1);
  const [limit] = useState<number>(10);
  const [filter, setFilter] = useState<string>('all');
  const { toast } = useToast();
  
  const fetchAuditLogs = async () => {
    try {
      setLoading(true);
      
      // Calculate offset
      const offset = (page - 1) * limit;
      
      // Build URL with query parameters
      let url = `/api/admin/trading/audit-log?limit=${limit}&offset=${offset}`;
      if (filter !== 'all') {
        url += `&action=${filter}`;
      }
      
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch audit logs: ${response.status}`);
      }
      
      const data: AuditLogResponse = await response.json();
      setLogs(data.logs);
      setTotal(data.total);
    } catch (error) {
      console.error('Error fetching audit logs:', error);
      toast({
        title: "Error",
        description: "Failed to load trading audit logs",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };
  
  // Initial fetch
  useEffect(() => {
    fetchAuditLogs();
  }, [page, filter, toast]);
  
  // Handle filter change
  const handleFilterChange = (value: string) => {
    setFilter(value);
    setPage(1); // Reset to first page when filter changes
  };
  
  // Render action badge
  const renderActionBadge = (action: string) => {
    if (action === 'paused') {
      return (
        <Badge variant="destructive" className="flex items-center gap-1">
          <AlertTriangle className="h-3 w-3" />
          Paused
        </Badge>
      );
    } else {
      return (
        <Badge variant="success" className="flex items-center gap-1 bg-green-600">
          <RefreshCw className="h-3 w-3" />
          Resumed
        </Badge>
      );
    }
  };
  
  // Render restriction level
  const renderRestrictionLevel = (level?: string) => {
    if (!level || level === 'full') return 'Full pause';
    if (level === 'read_only') return 'Read-only mode';
    if (level === 'amount_limited') return 'Amount limited';
    return level;
  };
  
  if (loading && logs.length === 0) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle>Trading Audit Log</CardTitle>
          <CardDescription>History of trading status changes</CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center items-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }
  
  // Calculate total pages
  const totalPages = Math.ceil(total / limit);
  
  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <div className="flex justify-between items-center">
          <div>
            <CardTitle>Trading Audit Log</CardTitle>
            <CardDescription>History of trading status changes</CardDescription>
          </div>
          <Select value={filter} onValueChange={handleFilterChange}>
            <SelectTrigger className="w-[120px]">
              <SelectValue placeholder="Filter" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Actions</SelectItem>
              <SelectItem value="paused">Paused Only</SelectItem>
              <SelectItem value="resumed">Resumed Only</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        {logs.length === 0 ? (
          <div className="py-8 text-center text-muted-foreground">
            No audit log entries found
          </div>
        ) : (
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Action</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>Admin</TableHead>
                  <TableHead>Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell>{renderActionBadge(log.action)}</TableCell>
                    <TableCell className="font-mono text-xs">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-3 w-3 text-muted-foreground" />
                        {format(new Date(log.timestamp), 'yyyy-MM-dd HH:mm:ss')}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <User className="h-3 w-3 text-muted-foreground" />
                        <span className="truncate max-w-[120px]">
                          {log.admin_email || log.admin_id}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {log.action === 'paused' ? (
                        <div className="space-y-1 text-xs">
                          {log.reason && (
                            <div className="flex items-start gap-1">
                              <Info className="h-3 w-3 text-muted-foreground mt-0.5" />
                              <span className="truncate max-w-[200px]">{log.reason}</span>
                            </div>
                          )}
                          {log.restriction_level && (
                            <div className="flex items-center gap-1">
                              <Shield className="h-3 w-3 text-muted-foreground" />
                              <span>{renderRestrictionLevel(log.restriction_level)}</span>
                            </div>
                          )}
                          {log.auto_resume_at && (
                            <div className="flex items-center gap-1">
                              <Calendar className="h-3 w-3 text-green-500" />
                              <span>Auto-resume: {format(new Date(log.auto_resume_at), 'yyyy-MM-dd HH:mm')}</span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="text-xs text-muted-foreground">
                          {log.reason || "Trading resumed"}
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
      <CardFooter className="flex justify-between">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setPage(page - 1)}
          disabled={page === 1 || loading}
        >
          <ArrowDownIcon className="h-4 w-4 mr-1" />
          Previous
        </Button>
        <div className="text-sm text-muted-foreground">
          Page {page} of {totalPages || 1}
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setPage(page + 1)}
          disabled={page >= totalPages || loading}
        >
          Next
          <ArrowUpIcon className="h-4 w-4 ml-1" />
        </Button>
      </CardFooter>
    </Card>
  );
} 