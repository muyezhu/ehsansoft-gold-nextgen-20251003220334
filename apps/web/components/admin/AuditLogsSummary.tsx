'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/use-toast';
import { 
  Clock, 
  User, 
  Search, 
  AlertTriangle, 
  CheckCircle2, 
  Shield, 
  ExternalLink,
  FileText
} from 'lucide-react';
import { format } from 'date-fns';
import { AdminService, AuditLogItem } from '@/lib/api/admin';

export function AuditLogsSummary() {
  const [recentLogs, setRecentLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [chainValid, setChainValid] = useState<boolean | null>(null);
  const [verifyingChain, setVerifyingChain] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchRecentLogs();
  }, []);

  const fetchRecentLogs = async () => {
    try {
      setLoading(true);
      const { logs } = await AdminService.getAuditLogs({
        limit: 5,
        offset: 0
      });
      
      setRecentLogs(logs);
    } catch (error) {
      console.error('Error fetching recent audit logs:', error);
      toast({
        title: 'Error',
        description: 'Failed to load recent audit logs',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const verifyChain = async () => {
    try {
      setVerifyingChain(true);
      const { valid } = await AdminService.verifyAuditLogChain();
      
      setChainValid(valid);
      toast({
        title: valid ? 'Verification Successful' : 'Verification Failed',
        description: valid 
          ? 'Audit log chain integrity is valid' 
          : 'Audit log chain integrity has been compromised',
        variant: valid ? 'default' : 'destructive'
      });
    } catch (error) {
      console.error('Error verifying audit log chain:', error);
      setChainValid(false);
      toast({
        title: 'Error',
        description: 'Failed to verify audit log chain',
        variant: 'destructive'
      });
    } finally {
      setVerifyingChain(false);
    }
  };

  const getResourceBadge = (resourceType: string) => {
    switch (resourceType.toLowerCase()) {
      case 'user':
        return (
          <Badge variant="outline" className="flex items-center gap-1 border-blue-200 bg-blue-50 text-blue-700">
            <User className="h-3 w-3" />
            User
          </Badge>
        );
      case 'order':
        return (
          <Badge variant="outline" className="flex items-center gap-1 border-purple-200 bg-purple-50 text-purple-700">
            <FileText className="h-3 w-3" />
            Order
          </Badge>
        );
      case 'wallet':
        return (
          <Badge variant="outline" className="flex items-center gap-1 border-green-200 bg-green-50 text-green-700">
            <Shield className="h-3 w-3" />
            Wallet
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="flex items-center gap-1">
            <FileText className="h-3 w-3" />
            {resourceType}
          </Badge>
        );
    }
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex justify-between items-center">
          <div>
            <CardTitle>Audit Logs</CardTitle>
            <CardDescription>Recent system activities</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            {chainValid !== null && (
              <Badge 
                variant={chainValid ? "default" : "destructive"}
                className="gap-1 flex items-center"
              >
                {chainValid ? (
                  <>
                    <CheckCircle2 className="h-3 w-3" />
                    <span>Verified</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-3 w-3" />
                    <span>Tampered</span>
                  </>
                )}
              </Badge>
            )}
            <Button 
              variant="outline" 
              size="sm" 
              onClick={verifyChain}
              disabled={verifyingChain}
            >
              {verifyingChain ? (
                <>
                  <span className="animate-spin mr-1">⏳</span> Verifying...
                </>
              ) : (
                'Verify Chain'
              )}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-8 w-8 rounded-full" />
                <div className="space-y-1.5 flex-1">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : recentLogs.length === 0 ? (
          <div className="py-6 text-center text-muted-foreground">
            No audit logs found
          </div>
        ) : (
          <div className="space-y-4">
            {recentLogs.map((log) => (
              <div key={log.id} className="flex gap-3 items-start border-b pb-3 last:border-0 last:pb-0">
                <div className="rounded-full bg-muted p-2 flex-shrink-0">
                  <Clock className="h-4 w-4 text-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap gap-2 items-center mb-1">
                    <div className="font-medium truncate">
                      {log.action}
                    </div>
                    {getResourceBadge(log.resource_type)}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <User className="h-3 w-3" />
                      <span className="truncate">
                        {log.user?.name || log.user?.email || log.user_id || 'System'}
                      </span>
                    </div>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {format(new Date(log.timestamp), 'MMM d, yyyy HH:mm:ss')}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
      <CardFooter>
        <Button variant="outline" size="sm" className="w-full" asChild>
          <Link href="/admin/audit">
            <Search className="mr-2 h-4 w-4" />
            View All Logs
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
} 