"use client";

import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AlertTriangle, BarChart, Clock, FileWarning, Hourglass, Wallet } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { Skeleton } from '@/components/ui/skeleton';

interface RiskAlert {
  id: string;
  type: 'large_withdrawal' | 'price_feed_gap' | 'failed_transaction' | 'suspicious_activity';
  severity: 'low' | 'medium' | 'high' | 'critical';
  timestamp: string;
  message: string;
  details: {
    userId?: string;
    userName?: string;
    amount?: number;
    currency?: string;
    transactionId?: string;
    duration?: number; // For gaps, in seconds
  };
  status: 'new' | 'acknowledged' | 'resolved';
}

export default function AdminRiskPage() {
  const { toast } = useToast();
  const [alerts, setAlerts] = useState<RiskAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef<WebSocket | null>(null);
  
  // Connect to WebSocket
  useEffect(() => {
    const connectWebSocket = () => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      // Connect to the new endpoint
      const socket = new WebSocket(`${protocol}//${window.location.host}/api/ws/risk`);
      
      socket.onopen = () => {
        console.log('WebSocket connected to risk monitoring');
        setIsConnected(true);
        toast({
          title: 'Connected to risk monitoring',
          description: 'You will receive real-time alerts',
        });
      };
      
      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.event === 'risk_alert' && data.data?.type === 'risk_alert') {
            // Add new alert to the list
            setAlerts(prev => [data.data.alert, ...prev]);
            
            // Show a toast notification for critical and high severity alerts
            if (['critical', 'high'].includes(data.data.alert.severity)) {
              toast({
                title: `${data.data.alert.severity.toUpperCase()} Risk Alert`,
                description: data.data.alert.message,
                variant: 'destructive',
              });
            }
          }
        } catch (error) {
          console.error('Error processing WebSocket message:', error);
        }
      };
      
      socket.onclose = () => {
        console.log('WebSocket disconnected from risk monitoring');
        setIsConnected(false);
        
        // Try to reconnect after a delay
        setTimeout(() => {
          if (document.visibilityState !== 'hidden') {
            connectWebSocket();
          }
        }, 3000);
      };
      
      socket.onerror = (error) => {
        console.error('WebSocket error:', error);
        socket.close();
      };
      
      socketRef.current = socket;
    };
    
    connectWebSocket();
    
    // Clean up on unmount
    return () => {
      if (socketRef.current) {
        socketRef.current.close();
      }
    };
  }, [toast]);
  
  // Load initial alerts
  useEffect(() => {
    const fetchInitialAlerts = async () => {
      try {
        setLoading(true);
        const response = await fetch('/api/admin/risk/alerts');
        
        if (!response.ok) {
          throw new Error(`Error fetching alerts: ${response.status}`);
        }
        
        const data = await response.json();
        setAlerts(data.alerts);
      } catch (error) {
        console.error('Failed to fetch risk alerts:', error);
        toast({
          title: 'Error',
          description: 'Failed to load risk alerts',
          variant: 'destructive',
        });
        
        // Load mock data for development
        const mockAlerts: RiskAlert[] = [
          {
            id: '1',
            type: 'large_withdrawal',
            severity: 'critical',
            timestamp: new Date().toISOString(),
            message: 'Extremely large withdrawal detected',
            details: {
              userId: '12345',
              userName: 'Mohammad Ahmadi',
              amount: 2500000000,
              currency: 'IRT',
              transactionId: 'tx_9876543210'
            },
            status: 'new'
          },
          {
            id: '2',
            type: 'price_feed_gap',
            severity: 'high',
            timestamp: new Date(Date.now() - 5 * 60000).toISOString(),
            message: 'Price feed gap detected for 3 minutes',
            details: {
              duration: 180
            },
            status: 'acknowledged'
          },
          {
            id: '3',
            type: 'suspicious_activity',
            severity: 'medium',
            timestamp: new Date(Date.now() - 30 * 60000).toISOString(),
            message: 'Multiple failed login attempts',
            details: {
              userId: '54321',
              userName: 'Ali Mohammadi'
            },
            status: 'new'
          }
        ];
        setAlerts(mockAlerts);
      } finally {
        setLoading(false);
      }
    };
    
    fetchInitialAlerts();
  }, [toast]);
  
  // Acknowledge an alert
  const acknowledgeAlert = async (alertId: string) => {
    try {
      const response = await fetch(`/api/admin/risk/alerts/${alertId}/acknowledge`, {
        method: 'POST'
      });
      
      if (!response.ok) {
        throw new Error(`Error acknowledging alert: ${response.status}`);
      }
      
      // Update local state
      setAlerts(prev => prev.map(alert => 
        alert.id === alertId ? { ...alert, status: 'acknowledged' } : alert
      ));
      
      toast({
        title: 'Alert Acknowledged',
        description: 'The alert has been marked as acknowledged',
      });
    } catch (error) {
      console.error('Failed to acknowledge alert:', error);
      toast({
        title: 'Error',
        description: 'Failed to acknowledge the alert',
        variant: 'destructive',
      });
    }
  };
  
  // Resolve an alert
  const resolveAlert = async (alertId: string) => {
    try {
      const response = await fetch(`/api/admin/risk/alerts/${alertId}/resolve`, {
        method: 'POST'
      });
      
      if (!response.ok) {
        throw new Error(`Error resolving alert: ${response.status}`);
      }
      
      // Update local state
      setAlerts(prev => prev.map(alert => 
        alert.id === alertId ? { ...alert, status: 'resolved' } : alert
      ));
      
      toast({
        title: 'Alert Resolved',
        description: 'The alert has been marked as resolved',
      });
    } catch (error) {
      console.error('Failed to resolve alert:', error);
      toast({
        title: 'Error',
        description: 'Failed to resolve the alert',
        variant: 'destructive',
      });
    }
  };
  
  // Helper function to format currency values
  const formatCurrency = (value: number, currency: string) => {
    if (currency === 'IRT') {
      // Convert to Toman (divide by 10000 for Rial to Toman)
      return `${(value / 10000).toLocaleString()} تومان`;
    }
    return `${value.toLocaleString()} ${currency}`;
  };
  
  // Helper function to format timestamps relative to now
  const formatTimeAgo = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    
    const diffSecs = Math.floor(diffMs / 1000);
    if (diffSecs < 60) return `${diffSecs} seconds ago`;
    
    const diffMins = Math.floor(diffSecs / 60);
    if (diffMins < 60) return `${diffMins} minutes ago`;
    
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} hours ago`;
    
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays} days ago`;
  };
  
  // Helper function to render alert icon based on type
  const renderAlertIcon = (type: string) => {
    switch (type) {
      case 'large_withdrawal':
        return <Wallet className="h-4 w-4" />;
      case 'price_feed_gap':
        return <BarChart className="h-4 w-4" />;
      case 'failed_transaction':
        return <FileWarning className="h-4 w-4" />;
      case 'suspicious_activity':
        return <AlertTriangle className="h-4 w-4" />;
      default:
        return <AlertTriangle className="h-4 w-4" />;
    }
  };
  
  // Helper function to render severity badge
  const renderSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'critical':
        return <Badge variant="destructive">Critical</Badge>;
      case 'high':
        return <Badge variant="destructive" className="bg-orange-500">High</Badge>;
      case 'medium':
        return <Badge variant="outline" className="border-yellow-500 text-yellow-500">Medium</Badge>;
      case 'low':
        return <Badge variant="outline" className="border-blue-500 text-blue-500">Low</Badge>;
      default:
        return <Badge>{severity}</Badge>;
    }
  };
  
  // Helper function to render status badge
  const renderStatusBadge = (status: string) => {
    switch (status) {
      case 'new':
        return <Badge variant="outline" className="border-red-500 text-red-500">New</Badge>;
      case 'acknowledged':
        return <Badge variant="outline" className="border-amber-500 text-amber-500">Acknowledged</Badge>;
      case 'resolved':
        return <Badge variant="outline" className="border-green-500 text-green-500">Resolved</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };
  
  // Add a function to simulate a large withdrawal alert
  const simulateLargeWithdrawal = async () => {
    try {
      // Create a large withdrawal alert with critical severity
      const response = await fetch('/api/admin/simulation/risk-alert', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: 'large_withdrawal',
          severity: 'critical',
          amount: 3_500_000_000, // 3.5 billion IRT
          message: 'SIMULATED: Large withdrawal detected',
          userName: 'Test User',
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to simulate alert');
      }

      toast({
        title: 'Alert Simulation',
        description: 'Large withdrawal alert has been simulated',
      });
    } catch (error) {
      console.error('Error simulating alert:', error);
      toast({
        title: 'Simulation Failed',
        description: 'Failed to simulate alert',
        variant: 'destructive',
      });
    }
  };
  
  return (
    <div className="p-6">
            <div className="flex justify-between items-center mb-6">        <div>          <h1 className="text-3xl font-bold">Risk Monitoring</h1>          <p className="text-muted-foreground">Real-time alerts and monitoring for suspicious activities</p>        </div>        <div className="flex items-center gap-2">          <Button             variant="outline"             size="sm"             className="mr-2"            onClick={simulateLargeWithdrawal}          >            <AlertTriangle className="w-4 h-4 mr-1" />            Simulate Large Withdrawal          </Button>          {isConnected ? (            <Badge variant="outline" className="bg-green-100 text-green-800 border-green-300">              <span className="h-2 w-2 rounded-full bg-green-500 mr-1 inline-block"></span> Connected            </Badge>          ) : (            <Badge variant="outline" className="bg-red-100 text-red-800 border-red-300">              <span className="h-2 w-2 rounded-full bg-red-500 mr-1 inline-block"></span> Disconnected            </Badge>          )}        </div>      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <AlertTriangle className="mr-2 h-5 w-5 text-red-500" />
              Critical Alerts
            </CardTitle>
            <CardDescription>Highest priority issues</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {loading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                alerts.filter(a => a.severity === 'critical' && a.status !== 'resolved').length
              )}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Wallet className="mr-2 h-5 w-5 text-amber-500" />
              Large Withdrawals (24h)
            </CardTitle>
            <CardDescription>Withdrawals over 1 billion IRR</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {loading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                alerts.filter(a => a.type === 'large_withdrawal').length
              )}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <BarChart className="mr-2 h-5 w-5 text-blue-500" />
              Price Feed Status
            </CardTitle>
            <CardDescription>Monitoring data feed reliability</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold flex items-center">
              {loading ? (
                <Skeleton className="h-8 w-16" />
              ) : alerts.some(a => a.type === 'price_feed_gap' && a.status !== 'resolved') ? (
                <span className="text-red-500 flex items-center">
                  <AlertTriangle className="mr-2 h-5 w-5" /> Issue Detected
                </span>
              ) : (
                <span className="text-green-500">Healthy</span>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
      
      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Active Risk Alerts</CardTitle>
          <CardDescription>
            Showing all active alerts requiring attention
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="flex flex-col gap-2">
                  <Skeleton className="h-6 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              ))}
            </div>
          ) : alerts.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>No active alerts at this time</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Severity</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Message</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {alerts.map(alert => (
                  <TableRow key={alert.id} className={alert.status === 'new' ? 'bg-amber-50' : ''}>
                    <TableCell>{renderSeverityBadge(alert.severity)}</TableCell>
                    <TableCell className="flex items-center gap-2">
                      {renderAlertIcon(alert.type)}
                      {alert.type.replace('_', ' ')}
                    </TableCell>
                    <TableCell>
                      <div>{alert.message}</div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {alert.details.userId && `User: ${alert.details.userName || alert.details.userId}`}
                        {alert.details.amount && ` • Amount: ${formatCurrency(alert.details.amount, alert.details.currency || 'IRT')}`}
                        {alert.details.duration && ` • Duration: ${alert.details.duration}s`}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3 text-muted-foreground" />
                        <span title={new Date(alert.timestamp).toLocaleString()}>
                          {formatTimeAgo(alert.timestamp)}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>{renderStatusBadge(alert.status)}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        {alert.status === 'new' && (
                          <button
                            onClick={() => acknowledgeAlert(alert.id)}
                            className="text-xs underline text-blue-500 hover:text-blue-700"
                          >
                            Acknowledge
                          </button>
                        )}
                        {alert.status !== 'resolved' && (
                          <button
                            onClick={() => resolveAlert(alert.id)}
                            className="text-xs underline text-green-500 hover:text-green-700"
                          >
                            Resolve
                          </button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      
      <div className="grid grid-cols-1 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Risk History (Last 7 Days)</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px] flex items-center justify-center bg-muted/20 rounded-md">
            <p className="text-muted-foreground">Risk trend visualization would go here</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 