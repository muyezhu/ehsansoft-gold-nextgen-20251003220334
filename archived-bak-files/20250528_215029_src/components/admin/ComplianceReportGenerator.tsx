'use client';

import React, { useState } from 'react';
import { 
  Calendar, 
  Download, 
  FileText, 
  RefreshCw, 
  Clock, 
  Mail, 
  AlertCircle,
  CheckCircle2,
  Filter
} from 'lucide-react';
import { format, subDays, startOfMonth, endOfMonth } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/use-toast';

// Define report types
const REPORT_TYPES = [
  { id: 'transaction', name: 'Transaction History', description: 'All transactions with user details and timestamps' },
  { id: 'kyc', name: 'KYC Verification', description: 'User verification status and document details' },
  { id: 'aml', name: 'AML Compliance', description: 'Anti-money laundering audit trail and flagged transactions' },
  { id: 'user', name: 'User Activity', description: 'User login, action logs, and session data' },
  { id: 'security', name: 'Security Report', description: 'Authentication events, failed logins, and security incidents' },
  { id: 'audit', name: 'Audit Log', description: 'System-wide audit trail with tamper-evident hash chain' },
  { id: 'regulatory', name: 'Regulatory Report', description: 'Formatted reports for specific regulatory requirements' }
];

// Define scheduled report data
const SCHEDULED_REPORTS = [
  { 
    id: 1, 
    name: 'Monthly KYC Status',
    type: 'kyc',
    schedule: 'Monthly',
    lastRun: '2025-04-01T08:00:00Z',
    recipients: ['compliance@example.com', 'security@example.com'],
    status: 'active'
  },
  { 
    id: 2, 
    name: 'Weekly Transaction Summary',
    type: 'transaction',
    schedule: 'Weekly',
    lastRun: '2025-04-07T08:00:00Z',
    recipients: ['finance@example.com'],
    status: 'active'
  },
  { 
    id: 3, 
    name: 'Daily Security Report',
    type: 'security',
    schedule: 'Daily',
    lastRun: '2025-04-11T08:00:00Z',
    recipients: ['security@example.com'],
    status: 'active'
  },
  { 
    id: 4, 
    name: 'Quarterly Regulatory Report',
    type: 'regulatory',
    schedule: 'Quarterly',
    lastRun: '2025-01-01T08:00:00Z',
    recipients: ['compliance@example.com', 'legal@example.com'],
    status: 'active'
  },
  { 
    id: 5, 
    name: 'AML Alert Summary',
    type: 'aml',
    schedule: 'Weekly',
    lastRun: '2025-04-07T08:00:00Z',
    recipients: ['compliance@example.com'],
    status: 'paused'
  }
];

// Define report history
const REPORT_HISTORY = [
  { 
    id: 101, 
    name: 'KYC Status Report', 
    type: 'kyc',
    generatedAt: '2025-04-01T08:00:00Z',
    generatedBy: 'system',
    size: '2.4 MB',
    format: 'PDF'
  },
  { 
    id: 102, 
    name: 'March Transaction Report', 
    type: 'transaction',
    generatedAt: '2025-04-01T08:30:00Z',
    generatedBy: 'admin@example.com',
    size: '5.8 MB',
    format: 'XLSX'
  },
  { 
    id: 103, 
    name: 'Weekly Security Audit', 
    type: 'security',
    generatedAt: '2025-03-31T09:00:00Z',
    generatedBy: 'system',
    size: '1.2 MB',
    format: 'PDF'
  },
  { 
    id: 104, 
    name: 'User Activity Summary', 
    type: 'user',
    generatedAt: '2025-03-30T10:15:00Z',
    generatedBy: 'admin@example.com',
    size: '3.5 MB',
    format: 'CSV'
  },
  { 
    id: 105, 
    name: 'AML Compliance Report', 
    type: 'aml',
    generatedAt: '2025-03-28T14:30:00Z',
    generatedBy: 'system',
    size: '8.2 MB',
    format: 'PDF'
  }
];

interface DateRange {
  from: Date;
  to: Date;
}

export function ComplianceReportGenerator() {
  const [selectedReportType, setSelectedReportType] = useState(REPORT_TYPES[0].id);
  const [dateRange, setDateRange] = useState<DateRange>({
    from: startOfMonth(new Date()),
    to: endOfMonth(new Date())
  });
  const [reportFormat, setReportFormat] = useState('PDF');
  const [isGenerating, setIsGenerating] = useState(false);
  const [includePersonalData, setIncludePersonalData] = useState(false);
  const [anonymizeData, setAnonymizeData] = useState(true);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [scheduleFrequency, setScheduleFrequency] = useState('weekly');
  const [scheduleTime, setScheduleTime] = useState('08:00');
  const [scheduleEmail, setScheduleEmail] = useState('');
  const [emailList, setEmailList] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState('generate');
  const [searchTerm, setSearchTerm] = useState('');

  // Filter scheduled reports based on search term
  const filteredScheduledReports = SCHEDULED_REPORTS.filter(report => 
    report.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    report.type.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Filter report history based on search term
  const filteredReportHistory = REPORT_HISTORY.filter(report => 
    report.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    report.type.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Handler for generating report
  const handleGenerateReport = () => {
    setIsGenerating(true);
    
    // Simulate API call with loading state
    setTimeout(() => {
      setIsGenerating(false);
      
      // Success toast notification
      toast({
        title: "Report Generated Successfully",
        description: `Your ${REPORT_TYPES.find(r => r.id === selectedReportType)?.name} report is ready for download.`,
        variant: "default",
      });
    }, 2500);
  };

  // Handler for adding email to schedule
  const handleAddEmail = () => {
    if (scheduleEmail && !emailList.includes(scheduleEmail)) {
      setEmailList([...emailList, scheduleEmail]);
      setScheduleEmail('');
    }
  };

  // Handler for removing email from list
  const handleRemoveEmail = (email: string) => {
    setEmailList(emailList.filter(e => e !== email));
  };

  // Handler for scheduling a report
  const handleScheduleReport = () => {
    // Simulate scheduling API call
    setTimeout(() => {
      toast({
        title: "Report Scheduled",
        description: `Your report will be generated ${scheduleFrequency} and sent to ${emailList.length} recipient(s).`,
        variant: "default",
      });
      setIsScheduleModalOpen(false);
    }, 1000);
  };

  // Function to get appropriate icon for report type
  const getReportIcon = (type: string) => {
    switch (type) {
      case 'transaction': return <FileText className="h-4 w-4" />;
      case 'kyc': return <FileText className="h-4 w-4" />;
      case 'aml': return <AlertCircle className="h-4 w-4" />;
      case 'user': return <FileText className="h-4 w-4" />;
      case 'security': return <FileText className="h-4 w-4" />;
      case 'audit': return <FileText className="h-4 w-4" />;
      case 'regulatory': return <FileText className="h-4 w-4" />;
      default: return <FileText className="h-4 w-4" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Compliance Reports</h2>
          <p className="text-muted-foreground">
            Generate, schedule, and manage regulatory compliance reports
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="generate">Generate Report</TabsTrigger>
          <TabsTrigger value="scheduled">Scheduled Reports</TabsTrigger>
          <TabsTrigger value="history">Report History</TabsTrigger>
        </TabsList>

        <TabsContent value="generate" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Generate Compliance Report</CardTitle>
              <CardDescription>
                Create a custom report for regulatory compliance and auditing purposes
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="report-type">Report Type</Label>
                <Select 
                  value={selectedReportType} 
                  onValueChange={setSelectedReportType}
                >
                  <SelectTrigger id="report-type">
                    <SelectValue placeholder="Select report type" />
                  </SelectTrigger>
                  <SelectContent>
                    {REPORT_TYPES.map(reportType => (
                      <SelectItem key={reportType.id} value={reportType.id}>
                        {reportType.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-sm text-muted-foreground">
                  {REPORT_TYPES.find(r => r.id === selectedReportType)?.description}
                </p>
              </div>

              <div className="space-y-2">
                <Label>Date Range</Label>
                <DateRangePicker 
                  initialDateFrom={dateRange.from}
                  initialDateTo={dateRange.to}
                  onUpdate={(values) => {
                    if (values.from && values.to) {
                      setDateRange({ from: values.from, to: values.to });
                    }
                  }}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="report-format">Report Format</Label>
                <Select value={reportFormat} onValueChange={setReportFormat}>
                  <SelectTrigger id="report-format">
                    <SelectValue placeholder="Select format" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PDF">PDF Document</SelectItem>
                    <SelectItem value="XLSX">Excel Spreadsheet</SelectItem>
                    <SelectItem value="CSV">CSV File</SelectItem>
                    <SelectItem value="JSON">JSON Data</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-4 pt-4">
                <h4 className="text-sm font-medium">Advanced Options</h4>
                <div className="flex items-center justify-between">
                  <div className="flex flex-col space-y-1">
                    <Label htmlFor="include-personal-data" className="text-sm">Include Personal Data</Label>
                    <p className="text-xs text-muted-foreground">Include personally identifiable information in the report</p>
                  </div>
                  <Switch 
                    id="include-personal-data" 
                    checked={includePersonalData} 
                    onCheckedChange={setIncludePersonalData} 
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex flex-col space-y-1">
                    <Label htmlFor="anonymize-data" className="text-sm">Anonymize Data</Label>
                    <p className="text-xs text-muted-foreground">Replace personal identifiers with pseudonyms</p>
                  </div>
                  <Switch 
                    id="anonymize-data" 
                    checked={anonymizeData} 
                    onCheckedChange={setAnonymizeData}
                    disabled={!includePersonalData} 
                  />
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex justify-between">
              <Button 
                variant="outline" 
                onClick={() => setIsScheduleModalOpen(true)}
              >
                <Clock className="mr-2 h-4 w-4" />
                Schedule Report
              </Button>
              <Button 
                onClick={handleGenerateReport}
                disabled={isGenerating}
              >
                {isGenerating ? (
                  <>
                    <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <FileText className="mr-2 h-4 w-4" />
                    Generate Report
                  </>
                )}
              </Button>
            </CardFooter>
          </Card>

          {isScheduleModalOpen && (
            <Card>
              <CardHeader>
                <CardTitle>Schedule Recurring Report</CardTitle>
                <CardDescription>
                  Configure automatic generation and delivery of this report
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="schedule-name">Report Name</Label>
                  <Input 
                    id="schedule-name" 
                    placeholder="Enter a name for this scheduled report" 
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="schedule-frequency">Frequency</Label>
                  <Select value={scheduleFrequency} onValueChange={setScheduleFrequency}>
                    <SelectTrigger id="schedule-frequency">
                      <SelectValue placeholder="Select frequency" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily">Daily</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="quarterly">Quarterly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="schedule-time">Generation Time</Label>
                  <Input 
                    id="schedule-time" 
                    type="time" 
                    value={scheduleTime}
                    onChange={(e) => setScheduleTime(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="recipients">Recipients</Label>
                  <div className="flex space-x-2">
                    <Input 
                      id="recipients" 
                      placeholder="Enter email address" 
                      type="email"
                      value={scheduleEmail}
                      onChange={(e) => setScheduleEmail(e.target.value)}
                    />
                    <Button type="button" onClick={handleAddEmail} variant="secondary">
                      Add
                    </Button>
                  </div>

                  {emailList.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {emailList.map((email, index) => (
                        <Badge key={index} variant="secondary" className="flex items-center gap-1">
                          <Mail className="h-3 w-3" />
                          {email}
                          <button
                            className="ml-1 rounded-full hover:bg-muted"
                            onClick={() => handleRemoveEmail(email)}
                          >
                            ×
                          </button>
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
              <CardFooter className="flex justify-between">
                <Button variant="outline" onClick={() => setIsScheduleModalOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleScheduleReport} disabled={emailList.length === 0}>
                  <Calendar className="mr-2 h-4 w-4" />
                  Schedule Report
                </Button>
              </CardFooter>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="scheduled" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Scheduled Reports</CardTitle>
                <div className="relative w-[250px]">
                  <Input
                    placeholder="Search reports..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8"
                  />
                  <Filter className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                </div>
              </div>
              <CardDescription>
                Manage your automated recurring reports
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px]">
                <div className="space-y-4">
                  {filteredScheduledReports.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-8 text-center">
                      <FileText className="mb-2 h-10 w-10 text-muted-foreground" />
                      <h3 className="text-lg font-medium">No scheduled reports found</h3>
                      <p className="text-sm text-muted-foreground">
                        Try adjusting your search or create a new scheduled report.
                      </p>
                    </div>
                  ) : (
                    filteredScheduledReports.map((report) => (
                      <Card key={report.id} className="overflow-hidden">
                        <div className="flex items-start justify-between p-4">
                          <div className="flex items-start space-x-4">
                            <div className="rounded-md bg-primary/10 p-2">
                              {getReportIcon(report.type)}
                            </div>
                            <div>
                              <h4 className="font-medium">{report.name}</h4>
                              <p className="text-sm text-muted-foreground">
                                {REPORT_TYPES.find(r => r.id === report.type)?.name} • {report.schedule}
                              </p>
                              <div className="mt-1 flex items-center space-x-2">
                                <p className="text-xs text-muted-foreground">
                                  Last run: {new Date(report.lastRun).toLocaleString()}
                                </p>
                                <Badge variant={report.status === 'active' ? 'default' : 'secondary'}>
                                  {report.status === 'active' ? 'Active' : 'Paused'}
                                </Badge>
                              </div>
                            </div>
                          </div>
                          <div className="flex space-x-2">
                            <Button variant="ghost" size="sm">
                              Edit
                            </Button>
                            <Button variant="ghost" size="sm">
                              {report.status === 'active' ? 'Pause' : 'Resume'}
                            </Button>
                          </div>
                        </div>
                        <div className="bg-muted/50 px-4 py-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-2">
                              <Mail className="h-3 w-3 text-muted-foreground" />
                              <p className="text-xs text-muted-foreground">
                                {report.recipients.length} recipient{report.recipients.length !== 1 ? 's' : ''}
                              </p>
                            </div>
                            <div className="flex space-x-2">
                              <Button variant="ghost" size="sm">
                                <FileText className="h-3 w-3 mr-1" />
                                Generate Now
                              </Button>
                            </div>
                          </div>
                        </div>
                      </Card>
                    ))
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Report History</CardTitle>
                <div className="relative w-[250px]">
                  <Input
                    placeholder="Search reports..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8"
                  />
                  <Filter className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                </div>
              </div>
              <CardDescription>
                Previously generated reports available for download
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px]">
                <div className="space-y-4">
                  {filteredReportHistory.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-8 text-center">
                      <FileText className="mb-2 h-10 w-10 text-muted-foreground" />
                      <h3 className="text-lg font-medium">No reports found</h3>
                      <p className="text-sm text-muted-foreground">
                        Try adjusting your search or generate a new report.
                      </p>
                    </div>
                  ) : (
                    filteredReportHistory.map((report) => (
                      <Card key={report.id} className="overflow-hidden">
                        <div className="flex items-start justify-between p-4">
                          <div className="flex items-start space-x-4">
                            <div className="rounded-md bg-primary/10 p-2">
                              {getReportIcon(report.type)}
                            </div>
                            <div>
                              <h4 className="font-medium">{report.name}</h4>
                              <p className="text-sm text-muted-foreground">
                                {REPORT_TYPES.find(r => r.id === report.type)?.name} • {report.format} ({report.size})
                              </p>
                              <div className="mt-1 flex items-center space-x-2">
                                <p className="text-xs text-muted-foreground">
                                  Generated: {new Date(report.generatedAt).toLocaleString()}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  By: {report.generatedBy}
                                </p>
                              </div>
                            </div>
                          </div>
                          <Button variant="ghost" size="sm">
                            <Download className="h-4 w-4 mr-1" />
                            Download
                          </Button>
                        </div>
                      </Card>
                    ))
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
} 