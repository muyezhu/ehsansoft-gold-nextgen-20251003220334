'use client';

import React, { useState, useEffect } from 'react';
import { 
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle 
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  BarChart3,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  Search,
  X
} from 'lucide-react';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { formatDistanceToNow, format, subDays } from 'date-fns';
import { toast } from '../ui/use-toast';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from '@/lib/dynamic-recharts';
import {
  PieChart as PieChartIcon,
  FilePdf,
  Calendar,
  RefreshCw,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Hourglass,
  Filter as FilterIcon,
  UserCog,
  Shield,
  ArrowUpDown,
  DownloadIcon,
  UserIcon
} from 'lucide-react';

// Types for compliance reporting
interface DocumentProcessingStats {
  totalDocuments: number;
  approved: number;
  rejected: number;
  pending: number;
  averageProcessingTimeHours: number;
  documentsByType: {
    type: string;
    count: number;
    approvalRate: number;
  }[];
}

interface AuditEntry {
  id: string;
  timestamp: Date;
  userType: 'customer' | 'admin' | 'system';
  userId: string;
  userName: string;
  documentId: string;
  documentType: string;
  action: 'uploaded' | 'approved' | 'rejected' | 'viewed' | 'downloaded' | 'deleted' | 'flagged';
  details?: string;
  ipAddress?: string;
  userAgent?: string;
}

interface ComplianceReportData {
  stats: DocumentProcessingStats;
  recentActivity: AuditEntry[];
  period: {
    startDate: Date;
    endDate: Date;
  };
}

interface ComplianceReportingProps {
  className?: string;
}

export const ComplianceReporting: React.FC<ComplianceReportingProps> = ({ className }) => {
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [reportData, setReportData] = useState<ComplianceReportData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [dateRange, setDateRange] = useState<{ from: Date; to: Date }>({
    from: subDays(new Date(), 30),
    to: new Date()
  });
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [documentTypeFilter, setDocumentTypeFilter] = useState<string>('all');
  const [actionTypeFilter, setActionTypeFilter] = useState<string>('all');

  // Filtered audit entries
  const [filteredAuditEntries, setFilteredAuditEntries] = useState<AuditEntry[]>([]);

  // Fetch report data based on date range
  useEffect(() => {
    fetchReportData(dateRange.from, dateRange.to);
  }, [dateRange]);

  // Update filtered audit entries when filters change
  useEffect(() => {
    if (reportData) {
      let filtered = reportData.recentActivity;
      
      // Filter by search query
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        filtered = filtered.filter(entry => 
          entry.userName.toLowerCase().includes(query) ||
          entry.documentId.toLowerCase().includes(query) ||
          entry.documentType.toLowerCase().includes(query) ||
          (entry.details && entry.details.toLowerCase().includes(query))
        );
      }
      
      // Filter by document type
      if (documentTypeFilter !== 'all') {
        filtered = filtered.filter(entry => 
          entry.documentType.toLowerCase() === documentTypeFilter.toLowerCase()
        );
      }
      
      // Filter by action type
      if (actionTypeFilter !== 'all') {
        filtered = filtered.filter(entry => 
          entry.action === actionTypeFilter
        );
      }
      
      setFilteredAuditEntries(filtered);
    }
  }, [reportData, searchQuery, documentTypeFilter, actionTypeFilter]);

  // Fetch report data
  const fetchReportData = async (startDate: Date, endDate: Date) => {
    setLoading(true);
    try {
      // Format dates for API request
      const formattedStartDate = startDate.toISOString().split('T')[0];
      const formattedEndDate = endDate.toISOString().split('T')[0];
      
      // Call the real API endpoint
      const response = await fetch(
        `/api/kyc/compliance-report?startDate=${formattedStartDate}&endDate=${formattedEndDate}`
      );
      
      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error || 'Failed to fetch report data');
      }
      
      setReportData(data.data);
      setFilteredAuditEntries(data.data.recentActivity);
    } catch (error) {
      console.error('Error fetching report data:', error);
      toast({
        title: "Error Loading Data",
        description: "There was a problem loading the compliance report. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Handle date range update
  const handleDateRangeUpdate = (range: { from: Date; to: Date }) => {
    setDateRange(range);
  };

  // Generate a report
  const generateReport = (format: 'pdf' | 'csv' | 'xlsx') => {
    if (!reportData) return;
    
    console.log(`Generating ${format.toUpperCase()} report for period:`, 
      format(dateRange.from, 'yyyy-MM-dd'),
      'to',
      format(dateRange.to, 'yyyy-MM-dd')
    );
    
    // In a real app, this would trigger an API call to generate and download the report
    alert(`Generating ${format.toUpperCase()} report. This would download a file in a real application.`);
  };

  // Reset filters
  const resetFilters = () => {
    setSearchQuery('');
    setDocumentTypeFilter('all');
    setActionTypeFilter('all');
  };

  // Helper to generate mock statistics
  const generateMockStats = (): DocumentProcessingStats => {
    const documentTypes = [
      'Passport',
      'ID Card',
      'Driver\'s License',
      'Utility Bill',
      'Bank Statement',
      'Tax Document',
      'Selfie'
    ];
    
    const approved = Math.floor(500 + Math.random() * 300);
    const rejected = Math.floor(50 + Math.random() * 100);
    const pending = Math.floor(20 + Math.random() * 50);
    const total = approved + rejected + pending;
    
    const documentsByType = documentTypes.map(type => {
      const count = Math.floor(10 + Math.random() * (total / documentTypes.length));
      return {
        type,
        count,
        approvalRate: Math.round((70 + Math.random() * 25) * 10) / 10 // 70-95% approval rate
      };
    });
    
    return {
      totalDocuments: total,
      approved,
      rejected,
      pending,
      averageProcessingTimeHours: Math.round((1 + Math.random() * 23) * 10) / 10,
      documentsByType
    };
  };

  // Helper to generate mock audit entries
  const generateMockAuditEntries = (count: number, startDate: Date, endDate: Date): AuditEntry[] => {
    const entries: AuditEntry[] = [];
    const userTypes: ('customer' | 'admin' | 'system')[] = ['customer', 'admin', 'system'];
    const actions: ('uploaded' | 'approved' | 'rejected' | 'viewed' | 'downloaded' | 'deleted' | 'flagged')[] = 
      ['uploaded', 'approved', 'rejected', 'viewed', 'downloaded', 'deleted', 'flagged'];
    const documentTypes = [
      'Passport',
      'ID Card',
      'Driver\'s License',
      'Utility Bill',
      'Bank Statement',
      'Tax Document',
      'Selfie'
    ];
    
    const startTimestamp = startDate.getTime();
    const endTimestamp = endDate.getTime();
    const timeRange = endTimestamp - startTimestamp;
    
    for (let i = 0; i < count; i++) {
      const userType = userTypes[Math.floor(Math.random() * userTypes.length)];
      const action = actions[Math.floor(Math.random() * actions.length)];
      const documentType = documentTypes[Math.floor(Math.random() * documentTypes.length)];
      
      // Generate a random timestamp within the date range
      const timestamp = new Date(startTimestamp + Math.random() * timeRange);
      
      entries.push({
        id: `AUD-${10000 + i}`,
        timestamp,
        userType,
        userId: userType === 'customer' 
          ? `USR-${1000 + Math.floor(Math.random() * 1000)}`
          : userType === 'admin'
            ? `ADM-${100 + Math.floor(Math.random() * 100)}`
            : 'SYSTEM',
        userName: userType === 'customer' 
          ? `User ${1000 + Math.floor(Math.random() * 1000)}`
          : userType === 'admin'
            ? `Admin ${100 + Math.floor(Math.random() * 100)}`
            : 'System',
        documentId: `DOC-${1000 + Math.floor(Math.random() * 1000)}`,
        documentType,
        action,
        details: action === 'rejected' 
          ? 'Document quality insufficient or expired'
          : action === 'flagged'
            ? 'Possible forgery detected'
            : undefined,
        ipAddress: userType !== 'system' ? `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}` : undefined,
        userAgent: userType !== 'system' ? 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/96.0.4664.110 Safari/537.36' : undefined
      });
    }
    
    // Sort by timestamp (newest first)
    return entries.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  };

  // Get badge variant based on action
  const getActionBadgeVariant = (action: string) => {
    switch(action) {
      case 'approved': return 'success';
      case 'rejected': return 'destructive';
      case 'flagged': return 'warning';
      case 'deleted': return 'destructive';
      case 'uploaded': return 'default';
      default: return 'outline';
    }
  };

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center">
            <BarChart3 className="mr-2 h-6 w-6" />
            Compliance Reporting
          </div>
          <div className="flex space-x-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => generateReport('pdf')}
              className="flex items-center"
            >
              <FilePdf className="h-4 w-4 mr-1" />
              PDF
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => generateReport('csv')}
              className="flex items-center"
            >
              <FileSpreadsheet className="h-4 w-4 mr-1" />
              CSV
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => generateReport('xlsx')}
              className="flex items-center"
            >
              <FileSpreadsheet className="h-4 w-4 mr-1" />
              XLSX
            </Button>
          </div>
        </CardTitle>
        <CardDescription>
          Generate compliance reports and view document processing statistics
        </CardDescription>
        
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 mt-4">
          <DateRangePicker
            initialDateFrom={dateRange.from}
            initialDateTo={dateRange.to}
            onUpdate={handleDateRangeUpdate}
          />
          
          <div className="text-sm text-muted-foreground">
            {reportData && (
              <span>
                Showing data from {format(reportData.period.startDate, 'MMM d, yyyy')} to {format(reportData.period.endDate, 'MMM d, yyyy')}
              </span>
            )}
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        <Tabs defaultValue="overview" value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="audit">Audit Log</TabsTrigger>
            <TabsTrigger value="regulatory">Regulatory Reports</TabsTrigger>
          </TabsList>
          
          <TabsContent value="overview">
            {loading ? (
              <div className="flex justify-center py-10">Loading overview data...</div>
            ) : reportData ? (
              <div className="space-y-6 mt-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium">Total Documents</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{reportData.stats.totalDocuments}</div>
                      <p className="text-xs text-muted-foreground mt-1">
                        In selected time period
                      </p>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium">Approval Rate</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">
                        {Math.round((reportData.stats.approved / reportData.stats.totalDocuments) * 100)}%
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {reportData.stats.approved} approved out of {reportData.stats.totalDocuments}
                      </p>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium">Pending Documents</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{reportData.stats.pending}</div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {Math.round((reportData.stats.pending / reportData.stats.totalDocuments) * 100)}% of total
                      </p>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium">Avg. Processing Time</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{reportData.stats.averageProcessingTimeHours}h</div>
                      <p className="text-xs text-muted-foreground mt-1">
                        From upload to decision
                      </p>
                    </CardContent>
                  </Card>
                </div>
                
                <div>
                  <h3 className="text-lg font-medium mb-4">Documents by Type</h3>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Document Type</TableHead>
                        <TableHead className="text-right">Count</TableHead>
                        <TableHead className="text-right">% of Total</TableHead>
                        <TableHead className="text-right">Approval Rate</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {reportData.stats.documentsByType.map(doc => (
                        <TableRow key={doc.type}>
                          <TableCell>{doc.type}</TableCell>
                          <TableCell className="text-right">{doc.count}</TableCell>
                          <TableCell className="text-right">
                            {Math.round((doc.count / reportData.stats.totalDocuments) * 100)}%
                          </TableCell>
                          <TableCell className="text-right">{doc.approvalRate}%</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                
                <div>
                  <h3 className="text-lg font-medium mb-4">Recent Activity</h3>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Time</TableHead>
                        <TableHead>User</TableHead>
                        <TableHead>Document</TableHead>
                        <TableHead>Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {reportData.recentActivity.slice(0, 5).map(entry => (
                        <TableRow key={entry.id}>
                          <TableCell>
                            <div className="flex flex-col">
                              <span>{format(entry.timestamp, 'MMM d, yyyy')}</span>
                              <span className="text-xs text-muted-foreground">
                                {format(entry.timestamp, 'h:mm a')}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col">
                              <span>{entry.userName}</span>
                              <span className="text-xs text-muted-foreground">
                                {entry.userType === 'customer' ? 'Customer' : 
                                 entry.userType === 'admin' ? 'Admin' : 'System'}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col">
                              <span>{entry.documentType}</span>
                              <span className="text-xs text-muted-foreground">{entry.documentId}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={getActionBadgeVariant(entry.action)}>
                              {entry.action.charAt(0).toUpperCase() + entry.action.slice(1)}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            ) : (
              <div className="flex justify-center py-10 text-muted-foreground">
                No overview data available
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="audit">
            {loading ? (
              <div className="flex justify-center py-10">Loading audit log...</div>
            ) : reportData ? (
              <div className="space-y-4 mt-4">
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="relative flex-1">
                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search audit log..."
                      className="pl-8"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  
                  <Select value={documentTypeFilter} onValueChange={setDocumentTypeFilter}>
                    <SelectTrigger className="w-full sm:w-[180px]">
                      <SelectValue placeholder="Document Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Documents</SelectItem>
                      <SelectItem value="passport">Passport</SelectItem>
                      <SelectItem value="id card">ID Card</SelectItem>
                      <SelectItem value="driver's license">Driver's License</SelectItem>
                      <SelectItem value="utility bill">Utility Bill</SelectItem>
                      <SelectItem value="bank statement">Bank Statement</SelectItem>
                      <SelectItem value="tax document">Tax Document</SelectItem>
                      <SelectItem value="selfie">Selfie</SelectItem>
                    </SelectContent>
                  </Select>
                  
                  <Select value={actionTypeFilter} onValueChange={setActionTypeFilter}>
                    <SelectTrigger className="w-full sm:w-[180px]">
                      <SelectValue placeholder="Action Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Actions</SelectItem>
                      <SelectItem value="uploaded">Uploaded</SelectItem>
                      <SelectItem value="approved">Approved</SelectItem>
                      <SelectItem value="rejected">Rejected</SelectItem>
                      <SelectItem value="viewed">Viewed</SelectItem>
                      <SelectItem value="downloaded">Downloaded</SelectItem>
                      <SelectItem value="deleted">Deleted</SelectItem>
                      <SelectItem value="flagged">Flagged</SelectItem>
                    </SelectContent>
                  </Select>
                  
                  {(searchQuery || documentTypeFilter !== 'all' || actionTypeFilter !== 'all') && (
                    <Button variant="ghost" size="sm" onClick={resetFilters} className="flex items-center h-10">
                      <X className="h-4 w-4 mr-1" />
                      Clear Filters
                    </Button>
                  )}
                </div>
                
                {filteredAuditEntries.length > 0 ? (
                  <div>
                    <div className="text-sm text-muted-foreground mb-2">
                      Showing {filteredAuditEntries.length} entries 
                      {(searchQuery || documentTypeFilter !== 'all' || actionTypeFilter !== 'all') && ' (filtered)'}
                    </div>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Timestamp</TableHead>
                          <TableHead>User</TableHead>
                          <TableHead>Document</TableHead>
                          <TableHead>Action</TableHead>
                          <TableHead>Details</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredAuditEntries.map(entry => (
                          <TableRow key={entry.id}>
                            <TableCell>
                              <div className="flex flex-col">
                                <span>{format(entry.timestamp, 'MMM d, yyyy')}</span>
                                <span className="text-xs text-muted-foreground">
                                  {format(entry.timestamp, 'h:mm:ss a')}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-col">
                                <span>{entry.userName}</span>
                                <span className="text-xs text-muted-foreground">
                                  {entry.userType === 'customer' ? 'Customer' : 
                                   entry.userType === 'admin' ? 'Admin' : 'System'}
                                </span>
                                {entry.ipAddress && (
                                  <span className="text-xs text-muted-foreground">
                                    IP: {entry.ipAddress}
                                  </span>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-col">
                                <span>{entry.documentType}</span>
                                <span className="text-xs text-muted-foreground">{entry.documentId}</span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant={getActionBadgeVariant(entry.action)}>
                                {entry.action.charAt(0).toUpperCase() + entry.action.slice(1)}
                              </Badge>
                            </TableCell>
                            <TableCell>{entry.details || '-'}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-8">
                    <p className="text-muted-foreground">No audit entries found with the current filters</p>
                    {(searchQuery || documentTypeFilter !== 'all' || actionTypeFilter !== 'all') && (
                      <Button variant="outline" size="sm" onClick={resetFilters} className="mt-2">
                        Clear Filters
                      </Button>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex justify-center py-10 text-muted-foreground">
                No audit log data available
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="regulatory">
            {loading ? (
              <div className="flex justify-center py-10">Loading regulatory reports...</div>
            ) : (
              <div className="space-y-6 mt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Monthly KYC Report</CardTitle>
                      <CardDescription>
                        Summarizes all KYC document processing activity for the month
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm">
                        This report includes detailed statistics on document processing,
                        approval/rejection rates, and processing times.
                      </p>
                      <div className="flex items-center gap-2 mt-4">
                        <Button variant="outline" size="sm" onClick={() => generateReport('pdf')}>
                          <FilePdf className="h-4 w-4 mr-1" />
                          Generate PDF
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => generateReport('xlsx')}>
                          <FileSpreadsheet className="h-4 w-4 mr-1" />
                          Generate Excel
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Rejected Documents Report</CardTitle>
                      <CardDescription>
                        Details of all rejected documents and reasons for rejection
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm">
                        This report details all rejected documents, including reason codes,
                        reviewer comments, and follow-up actions.
                      </p>
                      <div className="flex items-center gap-2 mt-4">
                        <Button variant="outline" size="sm" onClick={() => generateReport('pdf')}>
                          <FilePdf className="h-4 w-4 mr-1" />
                          Generate PDF
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => generateReport('xlsx')}>
                          <FileSpreadsheet className="h-4 w-4 mr-1" />
                          Generate Excel
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Flagged Documents Analysis</CardTitle>
                      <CardDescription>
                        Analysis of potentially fraudulent documents
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm">
                        This report highlights documents flagged as potentially fraudulent,
                        with detailed analysis and recommendations.
                      </p>
                      <div className="flex items-center gap-2 mt-4">
                        <Button variant="outline" size="sm" onClick={() => generateReport('pdf')}>
                          <FilePdf className="h-4 w-4 mr-1" />
                          Generate PDF
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Compliance Audit Report</CardTitle>
                      <CardDescription>
                        Complete audit trail for compliance verification
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm">
                        This comprehensive report provides a complete audit trail of all
                        document processing activities for regulatory compliance.
                      </p>
                      <div className="flex items-center gap-2 mt-4">
                        <Button variant="outline" size="sm" onClick={() => generateReport('pdf')}>
                          <FilePdf className="h-4 w-4 mr-1" />
                          Generate PDF
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => generateReport('xlsx')}>
                          <FileSpreadsheet className="h-4 w-4 mr-1" />
                          Generate Excel
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>
                
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Custom Regulatory Report</CardTitle>
                    <CardDescription>
                      Generate a customized report for specific regulatory needs
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium">Report Type</label>
                        <Select defaultValue="kyc_activity">
                          <SelectTrigger className="mt-1">
                            <SelectValue placeholder="Select Report Type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="kyc_activity">KYC Activity Report</SelectItem>
                            <SelectItem value="document_verification">Document Verification Report</SelectItem>
                            <SelectItem value="suspicious_activity">Suspicious Activity Report</SelectItem>
                            <SelectItem value="processing_times">Processing Times Report</SelectItem>
                            <SelectItem value="user_activity">User Activity Report</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div>
                        <label className="text-sm font-medium">Output Format</label>
                        <Select defaultValue="pdf">
                          <SelectTrigger className="mt-1">
                            <SelectValue placeholder="Select Format" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pdf">PDF</SelectItem>
                            <SelectItem value="xlsx">Excel (XLSX)</SelectItem>
                            <SelectItem value="csv">CSV</SelectItem>
                            <SelectItem value="json">JSON</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    
                    <div className="mt-4">
                      <label className="text-sm font-medium">Include Sections</label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1">
                        <div className="flex items-center space-x-2">
                          <input type="checkbox" id="section-summary" defaultChecked />
                          <label htmlFor="section-summary" className="text-sm">Executive Summary</label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <input type="checkbox" id="section-details" defaultChecked />
                          <label htmlFor="section-details" className="text-sm">Detailed Statistics</label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <input type="checkbox" id="section-charts" defaultChecked />
                          <label htmlFor="section-charts" className="text-sm">Charts & Visualizations</label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <input type="checkbox" id="section-logs" defaultChecked />
                          <label htmlFor="section-logs" className="text-sm">Full Audit Logs</label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <input type="checkbox" id="section-recommendations" />
                          <label htmlFor="section-recommendations" className="text-sm">Recommendations</label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <input type="checkbox" id="section-raw" />
                          <label htmlFor="section-raw" className="text-sm">Raw Data Appendix</label>
                        </div>
                      </div>
                    </div>
                    
                    <Button className="mt-6" onClick={() => generateReport('pdf')}>
                      Generate Custom Report
                    </Button>
                  </CardContent>
                </Card>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
      
      <CardFooter className="border-t pt-6 flex justify-between flex-wrap gap-2">
        <div className="text-sm text-muted-foreground">
          Compliance reporting for KYC document processing
        </div>
        
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => fetchReportData(dateRange.from, dateRange.to)}>
            Refresh Data
          </Button>
          <Button variant="default" size="sm" onClick={() => generateReport('pdf')}>
            Export Current View
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
};

export default ComplianceReporting; 