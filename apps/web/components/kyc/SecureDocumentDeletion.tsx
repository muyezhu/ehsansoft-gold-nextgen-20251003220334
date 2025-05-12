'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { toast } from '@/components/ui/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  FileText,
  Trash2,
  ShieldAlert,
  Clock,
  Calendar,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Eraser,
  Shield,
  HardDrive,
  History,
  Search,
  Filter,
  X,
} from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

// Types for document deletion
interface DocumentToDelete {
  id: string;
  fileName: string;
  documentType: string;
  userId: string;
  userName: string;
  uploadedAt: string;
  size: string;
  status: 'pending' | 'scheduled' | 'deleted' | 'failed';
  retentionPeriod?: string;
  expiryDate?: string;
  deletionMethod?: 'standard' | 'secure' | 'permanent';
  hasBackup?: boolean;
}

interface DeletionPolicy {
  id: string;
  name: string;
  description: string;
  documentTypes: string[];
  retentionPeriod: string;
  deletionMethod: 'standard' | 'secure' | 'permanent';
  requiresApproval: boolean;
  isActive: boolean;
}

interface DeletionRecord {
  id: string;
  documentId: string;
  documentName: string;
  userId: string;
  userName: string;
  deletedAt: string;
  deletionMethod: 'standard' | 'secure' | 'permanent';
  requestedBy: string;
  approvedBy?: string;
  status: 'completed' | 'failed' | 'verified';
  verificationHash?: string;
}

// Mock data for demonstration
const MOCK_DOCUMENTS: DocumentToDelete[] = [
  {
    id: 'doc-001',
    fileName: 'passport_scan.jpg',
    documentType: 'Passport',
    userId: 'user-001',
    userName: 'John Smith',
    uploadedAt: '2024-01-15T10:30:00Z',
    size: '2.4 MB',
    status: 'pending',
    retentionPeriod: '5 years',
    expiryDate: '2029-01-15T10:30:00Z',
    deletionMethod: 'secure',
    hasBackup: true
  },
  {
    id: 'doc-002',
    fileName: 'drivers_license.pdf',
    documentType: 'Driving License',
    userId: 'user-002',
    userName: 'Sarah Johnson',
    uploadedAt: '2024-02-20T14:15:00Z',
    size: '1.8 MB',
    status: 'scheduled',
    retentionPeriod: '3 years',
    expiryDate: '2027-02-20T14:15:00Z',
    deletionMethod: 'permanent',
    hasBackup: false
  },
  {
    id: 'doc-003',
    fileName: 'utility_bill_jan2024.pdf',
    documentType: 'Utility Bill',
    userId: 'user-003',
    userName: 'Miguel Rodriguez',
    uploadedAt: '2024-03-05T09:45:00Z',
    size: '850 KB',
    status: 'deleted',
    retentionPeriod: '1 year',
    expiryDate: '2025-03-05T09:45:00Z',
    deletionMethod: 'standard',
    hasBackup: true
  },
  {
    id: 'doc-004',
    fileName: 'id_card_front.jpg',
    documentType: 'ID Card',
    userId: 'user-004',
    userName: 'Emma Thompson',
    uploadedAt: '2024-03-18T16:20:00Z',
    size: '1.2 MB',
    status: 'pending',
    retentionPeriod: '5 years',
    expiryDate: '2029-03-18T16:20:00Z',
    deletionMethod: 'secure',
    hasBackup: true
  },
  {
    id: 'doc-005',
    fileName: 'expired_passport.jpg',
    documentType: 'Passport',
    userId: 'user-001',
    userName: 'John Smith',
    uploadedAt: '2019-05-10T11:30:00Z',
    size: '2.1 MB',
    status: 'pending',
    retentionPeriod: '5 years',
    expiryDate: '2024-05-10T11:30:00Z',
    deletionMethod: 'secure',
    hasBackup: true
  }
];

const MOCK_POLICIES: DeletionPolicy[] = [
  {
    id: 'policy-001',
    name: 'Standard KYC Document Retention',
    description: 'Standard retention policy for KYC documents as per regulatory requirements',
    documentTypes: ['Passport', 'ID Card', 'Driving License'],
    retentionPeriod: '5 years',
    deletionMethod: 'secure',
    requiresApproval: true,
    isActive: true
  },
  {
    id: 'policy-002',
    name: 'Address Verification Documents',
    description: 'Retention policy for address verification documents',
    documentTypes: ['Utility Bill', 'Bank Statement'],
    retentionPeriod: '1 year',
    deletionMethod: 'standard',
    requiresApproval: false,
    isActive: true
  },
  {
    id: 'policy-003',
    name: 'Sensitive Document Handling',
    description: 'Special handling for highly sensitive documents',
    documentTypes: ['Tax Document', 'Financial Statement'],
    retentionPeriod: '7 years',
    deletionMethod: 'permanent',
    requiresApproval: true,
    isActive: true
  }
];

const MOCK_DELETION_RECORDS: DeletionRecord[] = [
  {
    id: 'del-001',
    documentId: 'doc-003',
    documentName: 'utility_bill_jan2024.pdf',
    userId: 'user-003',
    userName: 'Miguel Rodriguez',
    deletedAt: '2025-03-06T14:30:00Z',
    deletionMethod: 'standard',
    requestedBy: 'System (Automatic)',
    status: 'completed'
  },
  {
    id: 'del-002',
    documentId: 'doc-006',
    documentName: 'old_bank_statement.pdf',
    userId: 'user-002',
    userName: 'Sarah Johnson',
    deletedAt: '2025-02-15T09:45:00Z',
    deletionMethod: 'secure',
    requestedBy: 'admin@example.com',
    approvedBy: 'compliance@example.com',
    status: 'verified',
    verificationHash: 'a1b2c3d4e5f6g7h8i9j0'
  }
];

export function SecureDocumentDeletion() {
  const [documents, setDocuments] = useState<DocumentToDelete[]>(MOCK_DOCUMENTS);
  const [deletionPolicies, setDeletionPolicies] = useState<DeletionPolicy[]>(MOCK_POLICIES);
  const [deletionRecords, setDeletionRecords] = useState<DeletionRecord[]>(MOCK_DELETION_RECORDS);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'scheduled' | 'deleted' | 'failed'>('all');
  const [selectedDocument, setSelectedDocument] = useState<DocumentToDelete | null>(null);
  const [activeTab, setActiveTab] = useState<'documents' | 'policies' | 'records'>('documents');
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isSecureDeleteEnabled, setIsSecureDeleteEnabled] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [deleteProgress, setDeleteProgress] = useState(0);
  const [confirmationText, setConfirmationText] = useState('');

  // Filter documents based on search term and status
  const filteredDocuments = documents.filter(doc => {
    const matchesSearch = 
      doc.fileName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.documentType.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || doc.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  // Filter policies based on search term
  const filteredPolicies = deletionPolicies.filter(policy =>
    policy.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    policy.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    policy.documentTypes.some(type => type.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  // Filter deletion records based on search term
  const filteredRecords = deletionRecords.filter(record =>
    record.documentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    record.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    record.deletionMethod.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Format date for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' at ' + date.toLocaleTimeString();
  };

  // Handle document deletion
  const handleDeleteDocument = (document: DocumentToDelete) => {
    setSelectedDocument(document);
    setIsDeleteDialogOpen(true);
    setConfirmationText('');
  };

  // Process document deletion
  const processDocumentDeletion = () => {
    if (!selectedDocument) return;
    
    setIsLoading(true);
    setDeleteProgress(0);
    
    // Simulate multi-step secure deletion process
    const interval = setInterval(() => {
      setDeleteProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          
          setTimeout(() => {
            setIsLoading(false);
            setIsDeleteDialogOpen(false);
            
            // Update document status in the list
            setDocuments(prev => 
              prev.map(doc => 
                doc.id === selectedDocument.id 
                  ? { ...doc, status: 'deleted' } 
                  : doc
              )
            );
            
            // Add to deletion records
            const newRecord: DeletionRecord = {
              id: `del-${new Date().getTime()}`,
              documentId: selectedDocument.id,
              documentName: selectedDocument.fileName,
              userId: selectedDocument.userId,
              userName: selectedDocument.userName,
              deletedAt: new Date().toISOString(),
              deletionMethod: isSecureDeleteEnabled ? 'secure' : 'standard',
              requestedBy: 'admin@example.com',
              status: 'completed'
            };
            
            setDeletionRecords(prev => [...prev, newRecord]);
            
            toast({
              title: "Document Deleted Successfully",
              description: `${selectedDocument.fileName} has been securely deleted.`,
              variant: "default",
            });
            
            setSelectedDocument(null);
          }, 500);
          
          return 100;
        }
        return prev + Math.floor(Math.random() * 15);
      });
    }, 300);
  };

  // Get status badge for document
  const getStatusBadge = (status: 'pending' | 'scheduled' | 'deleted' | 'failed') => {
    switch (status) {
      case 'pending':
        return (
          <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
            <Clock className="h-3 w-3 mr-1" />
            Pending
          </Badge>
        );
      case 'scheduled':
        return (
          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
            <Calendar className="h-3 w-3 mr-1" />
            Scheduled
          </Badge>
        );
      case 'deleted':
        return (
          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            Deleted
          </Badge>
        );
      case 'failed':
        return (
          <Badge variant="destructive">
            <X className="h-3 w-3 mr-1" />
            Failed
          </Badge>
        );
    }
  };

  // Get method badge
  const getMethodBadge = (method: 'standard' | 'secure' | 'permanent') => {
    switch (method) {
      case 'standard':
        return (
          <Badge variant="outline">
            <Eraser className="h-3 w-3 mr-1" />
            Standard
          </Badge>
        );
      case 'secure':
        return (
          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
            <Shield className="h-3 w-3 mr-1" />
            Secure
          </Badge>
        );
      case 'permanent':
        return (
          <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
            <ShieldAlert className="h-3 w-3 mr-1" />
            Permanent
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Secure Document Deletion</h2>
          <p className="text-muted-foreground">
            Manage document deletion with secure deletion protocols
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as any)} className="space-y-4">
        <TabsList>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="policies">Deletion Policies</TabsTrigger>
          <TabsTrigger value="records">Deletion Records</TabsTrigger>
        </TabsList>

        <TabsContent value="documents" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle>Documents for Deletion</CardTitle>
                <div className="flex items-center space-x-2">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="search"
                      placeholder="Search documents..."
                      className="pl-8 w-[250px]"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                  <Button variant="outline" size="icon">
                    <Filter className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div className="flex space-x-2 mt-3">
                <Button 
                  variant={statusFilter === 'all' ? 'default' : 'outline'} 
                  size="sm"
                  onClick={() => setStatusFilter('all')}
                >
                  All
                </Button>
                <Button 
                  variant={statusFilter === 'pending' ? 'default' : 'outline'} 
                  size="sm"
                  onClick={() => setStatusFilter('pending')}
                  className={statusFilter === 'pending' ? '' : 'text-amber-700'}
                >
                  <Clock className="h-3 w-3 mr-1" />
                  Pending
                </Button>
                <Button 
                  variant={statusFilter === 'scheduled' ? 'default' : 'outline'} 
                  size="sm"
                  onClick={() => setStatusFilter('scheduled')}
                  className={statusFilter === 'scheduled' ? '' : 'text-blue-700'}
                >
                  <Calendar className="h-3 w-3 mr-1" />
                  Scheduled
                </Button>
                <Button 
                  variant={statusFilter === 'deleted' ? 'default' : 'outline'} 
                  size="sm"
                  onClick={() => setStatusFilter('deleted')}
                  className={statusFilter === 'deleted' ? '' : 'text-green-700'}
                >
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  Deleted
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Document</TableHead>
                    <TableHead>User</TableHead>
                    <TableHead>Uploaded</TableHead>
                    <TableHead>Expiry</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredDocuments.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-6">
                        <div className="flex flex-col items-center justify-center text-muted-foreground">
                          <FileText className="h-8 w-8 mb-2" />
                          <p>No documents found</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredDocuments.map((document) => (
                      <TableRow key={document.id}>
                        <TableCell>
                          <div className="font-medium">{document.fileName}</div>
                          <div className="text-sm text-muted-foreground">{document.documentType} • {document.size}</div>
                        </TableCell>
                        <TableCell>{document.userName}</TableCell>
                        <TableCell>{formatDate(document.uploadedAt)}</TableCell>
                        <TableCell>{document.expiryDate ? formatDate(document.expiryDate) : 'N/A'}</TableCell>
                        <TableCell>{getStatusBadge(document.status)}</TableCell>
                        <TableCell>{document.deletionMethod ? getMethodBadge(document.deletionMethod) : 'N/A'}</TableCell>
                        <TableCell>
                          {document.status !== 'deleted' && (
                            <Button 
                              variant="destructive" 
                              size="sm"
                              onClick={() => handleDeleteDocument(document)}
                            >
                              <Trash2 className="h-4 w-4 mr-1" />
                              Delete
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="policies" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle>Document Deletion Policies</CardTitle>
                <div className="flex items-center space-x-2">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="search"
                      placeholder="Search policies..."
                      className="pl-8 w-[250px]"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                  <Button>
                    + New Policy
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {filteredPolicies.length === 0 ? (
                  <div className="col-span-2 text-center py-6">
                    <div className="flex flex-col items-center justify-center text-muted-foreground">
                      <Shield className="h-8 w-8 mb-2" />
                      <p>No deletion policies found</p>
                    </div>
                  </div>
                ) : (
                  filteredPolicies.map((policy) => (
                    <Card key={policy.id} className="overflow-hidden">
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-lg">{policy.name}</CardTitle>
                          <Switch checked={policy.isActive} onCheckedChange={() => {}} />
                        </div>
                        <CardDescription>
                          {policy.description}
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="pb-2">
                        <div className="space-y-3">
                          <div className="grid grid-cols-3 gap-y-1 text-sm">
                            <div className="text-muted-foreground">Document Types:</div>
                            <div className="col-span-2">
                              <div className="flex flex-wrap gap-1">
                                {policy.documentTypes.map((type, index) => (
                                  <Badge key={index} variant="outline">{type}</Badge>
                                ))}
                              </div>
                            </div>
                            
                            <div className="text-muted-foreground">Retention Period:</div>
                            <div className="col-span-2">{policy.retentionPeriod}</div>
                            
                            <div className="text-muted-foreground">Deletion Method:</div>
                            <div className="col-span-2">{getMethodBadge(policy.deletionMethod)}</div>
                            
                            <div className="text-muted-foreground">Requires Approval:</div>
                            <div className="col-span-2">{policy.requiresApproval ? 'Yes' : 'No'}</div>
                          </div>
                        </div>
                      </CardContent>
                      <CardFooter>
                        <Button variant="outline" size="sm" className="w-full">
                          Edit Policy
                        </Button>
                      </CardFooter>
                    </Card>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="records" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle>Document Deletion Records</CardTitle>
                <div className="flex items-center space-x-2">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="search"
                      placeholder="Search records..."
                      className="pl-8 w-[250px]"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                  <Button variant="outline" size="icon">
                    <Filter className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Document Name</TableHead>
                    <TableHead>User</TableHead>
                    <TableHead>Deletion Date</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Requested By</TableHead>
                    <TableHead>Approved By</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRecords.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-6">
                        <div className="flex flex-col items-center justify-center text-muted-foreground">
                          <History className="h-8 w-8 mb-2" />
                          <p>No deletion records found</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredRecords.map((record) => (
                      <TableRow key={record.id}>
                        <TableCell>
                          <div className="font-medium">{record.documentName}</div>
                        </TableCell>
                        <TableCell>{record.userName}</TableCell>
                        <TableCell>{formatDate(record.deletedAt)}</TableCell>
                        <TableCell>{getMethodBadge(record.deletionMethod)}</TableCell>
                        <TableCell>{record.requestedBy}</TableCell>
                        <TableCell>{record.approvedBy || 'N/A'}</TableCell>
                        <TableCell>
                          <Badge 
                            variant={
                              record.status === 'completed' ? 'outline' : 
                              record.status === 'verified' ? 'default' : 
                              'destructive'
                            }
                            className={
                              record.status === 'completed' ? 'bg-green-50 text-green-700 border-green-200' : 
                              record.status === 'verified' ? 'bg-blue-50 text-blue-700 border-blue-200' : 
                              ''
                            }
                          >
                            {record.status === 'completed' && <CheckCircle2 className="h-3 w-3 mr-1" />}
                            {record.status === 'verified' && <Lock className="h-3 w-3 mr-1" />}
                            {record.status === 'failed' && <AlertTriangle className="h-3 w-3 mr-1" />}
                            {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {isLoading ? 'Deleting Document...' : 'Confirm Secure Deletion'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {isLoading ? (
                <div className="space-y-4">
                  <p>
                    {isSecureDeleteEnabled 
                      ? 'Performing secure deletion process. This ensures the document cannot be recovered even with specialized tools.' 
                      : 'Deleting document using standard deletion method.'}
                  </p>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Deletion progress</span>
                      <span>{deleteProgress}%</span>
                    </div>
                    <Progress value={deleteProgress} />
                  </div>
                  {isSecureDeleteEnabled && (
                    <div className="text-sm space-y-1">
                      <div className="text-green-600 flex items-center">
                        <CheckCircle2 className="h-3 w-3 mr-1" />
                        File metadata wiped
                      </div>
                      <div className={deleteProgress > 30 ? "text-green-600 flex items-center" : "text-muted-foreground flex items-center"}>
                        {deleteProgress > 30 ? <CheckCircle2 className="h-3 w-3 mr-1" /> : <Clock className="h-3 w-3 mr-1" />}
                        First pass: zero overwrite
                      </div>
                      <div className={deleteProgress > 60 ? "text-green-600 flex items-center" : "text-muted-foreground flex items-center"}>
                        {deleteProgress > 60 ? <CheckCircle2 className="h-3 w-3 mr-1" /> : <Clock className="h-3 w-3 mr-1" />}
                        Second pass: random pattern overwrite
                      </div>
                      <div className={deleteProgress > 90 ? "text-green-600 flex items-center" : "text-muted-foreground flex items-center"}>
                        {deleteProgress > 90 ? <CheckCircle2 className="h-3 w-3 mr-1" /> : <Clock className="h-3 w-3 mr-1" />}
                        Verification and audit log creation
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <p>
                    This will permanently delete the document &quot;{selectedDocument?.fileName}&quot;. 
                    This action cannot be undone and the document will be irretrievable.
                  </p>
                  
                  <div className="border rounded-md p-3 bg-amber-50 text-amber-800">
                    <div className="flex items-start">
                      <AlertTriangle className="h-5 w-5 mr-2 mt-0.5" />
                      <div>
                        <p className="font-medium">Warning</p>
                        <p className="text-sm">This document may be subject to regulatory retention requirements. Please ensure you have proper authorization before deletion.</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <Checkbox id="secure-delete" checked={isSecureDeleteEnabled} onCheckedChange={(checked) => setIsSecureDeleteEnabled(checked as boolean)} />
                      <Label htmlFor="secure-delete" className="font-medium">Use secure deletion method</Label>
                    </div>
                    <p className="text-sm text-muted-foreground pl-6">
                      Securely overwrite the file with multiple passes to prevent recovery using specialized tools. 
                      This process takes longer but provides maximum security.
                    </p>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="confirmation">Type &quot;DELETE&quot; to confirm</Label>
                    <Input 
                      id="confirmation" 
                      value={confirmationText} 
                      onChange={(e) => setConfirmationText(e.target.value)} 
                      placeholder="DELETE" 
                    />
                  </div>
                </div>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            {!isLoading && (
              <>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction 
                  className="bg-red-600 hover:bg-red-700" 
                  onClick={processDocumentDeletion}
                  disabled={confirmationText !== 'DELETE'}
                >
                  Delete Permanently
                </AlertDialogAction>
              </>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
} 