'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { 
  Table, 
  TableBody, 
  TableCaption, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/components/ui/use-toast';
import { Eye, Search, Filter, Calendar, Clock } from 'lucide-react';
import { DocumentViewer } from './DocumentViewer';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

// Types
interface Document {
  id: string;
  userId: string;
  userName: string;
  documentType: string;
  documentName: string;
  documentUrl: string;
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  notes?: string;
}

// Mock data for demonstration
const MOCK_DOCUMENTS: Document[] = [
  {
    id: 'doc-001',
    userId: 'user-001',
    userName: 'John Smith',
    documentType: 'ID Card',
    documentName: 'National ID Card - Front',
    documentUrl: 'https://placehold.co/600x400/png',
    status: 'pending',
    submittedAt: '2023-05-12T10:30:00Z',
  },
  {
    id: 'doc-002',
    userId: 'user-001',
    userName: 'John Smith',
    documentType: 'ID Card',
    documentName: 'National ID Card - Back',
    documentUrl: 'https://placehold.co/600x400/png',
    status: 'pending',
    submittedAt: '2023-05-12T10:32:00Z',
  },
  {
    id: 'doc-003',
    userId: 'user-002',
    userName: 'Emily Johnson',
    documentType: 'Passport',
    documentName: 'Passport - Photo Page',
    documentUrl: 'https://placehold.co/600x400/png',
    status: 'approved',
    submittedAt: '2023-05-10T14:20:00Z',
    reviewedAt: '2023-05-11T09:15:00Z',
    reviewedBy: 'Admin User',
  },
  {
    id: 'doc-004',
    userId: 'user-003',
    userName: 'Michael Brown',
    documentType: 'Proof of Address',
    documentName: 'Utility Bill',
    documentUrl: 'https://placehold.co/600x400/png',
    status: 'rejected',
    submittedAt: '2023-05-09T11:45:00Z',
    reviewedAt: '2023-05-10T13:22:00Z',
    reviewedBy: 'Admin User',
    notes: 'Document is more than 3 months old. Please provide a more recent document.',
  },
  {
    id: 'doc-005',
    userId: 'user-004',
    userName: 'Sarah Wilson',
    documentType: 'ID Card',
    documentName: 'Driver License - Front',
    documentUrl: 'https://placehold.co/600x400/png',
    status: 'pending',
    submittedAt: '2023-05-13T09:05:00Z',
  },
  {
    id: 'doc-006',
    userId: 'user-004',
    userName: 'Sarah Wilson',
    documentType: 'ID Card',
    documentName: 'Driver License - Back',
    documentUrl: 'https://placehold.co/600x400/png',
    status: 'pending',
    submittedAt: '2023-05-13T09:07:00Z',
  }
];

export function DocumentManagement() {
  const [documents, setDocuments] = useState<Document[]>(MOCK_DOCUMENTS);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [rejectionNote, setRejectionNote] = useState('');
  const [isRejectionDialogOpen, setIsRejectionDialogOpen] = useState(false);
  
  const { toast } = useToast();
  
  // Filter documents based on search term and filters
  const filteredDocuments = documents.filter(doc => {
    const matchesSearch = 
      doc.documentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.documentType.toLowerCase().includes(searchTerm.toLowerCase());
      
    const matchesStatus = statusFilter === 'all' || doc.status === statusFilter;
    const matchesType = typeFilter === 'all' || doc.documentType === typeFilter;
    
    return matchesSearch && matchesStatus && matchesType;
  });
  
  // Get unique document types for filter
  const documentTypes = Array.from(new Set(documents.map(doc => doc.documentType)));
  
  // Format date for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' at ' + date.toLocaleTimeString();
  };
  
  // Handle document view
  const handleViewDocument = (document: Document) => {
    setSelectedDocument(document);
    setIsViewDialogOpen(true);
  };
  
  // Handle document approval
  const handleApproveDocument = () => {
    if (!selectedDocument) return;
    
    // In a real implementation, this would make an API call
    const updatedDocuments = documents.map(doc => 
      doc.id === selectedDocument.id 
        ? {
            ...doc, 
            status: 'approved' as const,
            reviewedAt: new Date().toISOString(),
            reviewedBy: 'Current Admin User'
          } 
        : doc
    );
    
    setDocuments(updatedDocuments);
    setIsViewDialogOpen(false);
    
    toast({
      title: "Document Approved",
      description: `${selectedDocument.documentName} has been approved.`,
    });
  };
  
  // Handle document rejection
  const handleRejectClick = () => {
    setIsRejectionDialogOpen(true);
  };
  
  const handleRejectConfirm = () => {
    if (!selectedDocument) return;
    
    // In a real implementation, this would make an API call
    const updatedDocuments = documents.map(doc => 
      doc.id === selectedDocument.id 
        ? {
            ...doc, 
            status: 'rejected' as const,
            reviewedAt: new Date().toISOString(),
            reviewedBy: 'Current Admin User',
            notes: rejectionNote
          } 
        : doc
    );
    
    setDocuments(updatedDocuments);
    setIsViewDialogOpen(false);
    setIsRejectionDialogOpen(false);
    setRejectionNote('');
    
    toast({
      title: "Document Rejected",
      description: `${selectedDocument.documentName} has been rejected.`,
      variant: "destructive"
    });
  };
  
  // Get counts for each status
  const pendingCount = documents.filter(doc => doc.status === 'pending').length;
  const approvedCount = documents.filter(doc => doc.status === 'approved').length;
  const rejectedCount = documents.filter(doc => doc.status === 'rejected').length;
  
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">KYC Document Management</h2>
        <p className="text-muted-foreground">
          Review and manage customer KYC documents
        </p>
      </div>
      
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xl">Pending</CardTitle>
            <CardDescription>Documents awaiting review</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <span className="text-3xl font-bold">{pendingCount}</span>
              <Badge className="bg-yellow-500">{pendingCount > 0 ? 'Action Required' : 'All Clear'}</Badge>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xl">Approved</CardTitle>
            <CardDescription>Documents verified and accepted</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <span className="text-3xl font-bold">{approvedCount}</span>
              <Badge className="bg-green-500">Verified</Badge>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xl">Rejected</CardTitle>
            <CardDescription>Documents that need resubmission</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <span className="text-3xl font-bold">{rejectedCount}</span>
              <Badge className="bg-red-500">Rejected</Badge>
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4 bg-muted/50 dark:bg-muted/40 p-4 rounded-md transition-colors">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search documents..."
            className="pl-8"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className="flex gap-2">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
          
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter by type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              {documentTypes.map(type => (
                <SelectItem key={type} value={type}>{type}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      
      {/* Document Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Document</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Submitted</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredDocuments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8">
                    No documents found matching your criteria
                  </TableCell>
                </TableRow>
              ) : (
                <AnimatePresence initial={false}>
                  {filteredDocuments.map((document) => (
                    <motion.tr
                      key={document.id}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.2 }}
                      className="border-b transition-colors hover:bg-muted/50"
                    >
                      <TableCell className="font-medium">{document.documentName}</TableCell>
                      <TableCell>{document.userName}</TableCell>
                      <TableCell>{document.documentType}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        <div className="flex items-center">
                          <Calendar className="mr-2 h-4 w-4 text-muted-foreground" />
                          {formatDate(document.submittedAt)}
                        </div>
                      </TableCell>
                      <TableCell>
                      {document.status === 'pending' && (
                        <Badge variant="outline" className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">
                          <Clock className="mr-1 h-3 w-3" />
                          Pending
                        </Badge>
                      )}
                      {document.status === 'approved' && (
                        <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
                          Approved
                        </Badge>
                      )}
                      {document.status === 'rejected' && (
                        <Badge variant="destructive">
                          Rejected
                        </Badge>
                      )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewDocument(document)}
                        >
                          <Eye className="mr-1 h-4 w-4" />
                          View
                        </Button>
                      </TableCell>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      
      {/* Document Viewer Dialog */}
      {selectedDocument && (
        <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
          <DialogContent className="max-w-5xl">
            <DialogHeader>
              <DialogTitle>Document Review</DialogTitle>
              <DialogDescription>
                Reviewing document submitted by {selectedDocument.userName}
              </DialogDescription>
            </DialogHeader>
            
            <div className="grid grid-cols-1 lg:grid-cols-7 gap-6">
              <div className="lg:col-span-5">
                <DocumentViewer
                  documentUrl={selectedDocument.documentUrl}
                  documentName={selectedDocument.documentName}
                  documentType={selectedDocument.documentType}
                  onApprove={selectedDocument.status === 'pending' ? handleApproveDocument : undefined}
                  onReject={selectedDocument.status === 'pending' ? handleRejectClick : undefined}
                  readOnly={selectedDocument.status !== 'pending'}
                />
              </div>
              
              <div className="lg:col-span-2 space-y-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg">Document Details</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <h4 className="text-sm font-medium">User</h4>
                      <p className="text-sm text-muted-foreground">{selectedDocument.userName}</p>
                    </div>
                    <div>
                      <h4 className="text-sm font-medium">Document Type</h4>
                      <p className="text-sm text-muted-foreground">{selectedDocument.documentType}</p>
                    </div>
                    <div>
                      <h4 className="text-sm font-medium">Submitted</h4>
                      <p className="text-sm text-muted-foreground">{formatDate(selectedDocument.submittedAt)}</p>
                    </div>
                    
                    {selectedDocument.status !== 'pending' && (
                      <>
                        <div>
                          <h4 className="text-sm font-medium">Status</h4>
                          <div className="mt-1">
                            {selectedDocument.status === 'approved' && (
                              <Badge className="bg-green-100 text-green-800">
                                Approved
                              </Badge>
                            )}
                            {selectedDocument.status === 'rejected' && (
                              <Badge variant="destructive">
                                Rejected
                              </Badge>
                            )}
                          </div>
                        </div>
                        
                        {selectedDocument.reviewedAt && (
                          <div>
                            <h4 className="text-sm font-medium">Reviewed</h4>
                            <p className="text-sm text-muted-foreground">{formatDate(selectedDocument.reviewedAt)}</p>
                          </div>
                        )}
                        
                        {selectedDocument.reviewedBy && (
                          <div>
                            <h4 className="text-sm font-medium">Reviewed By</h4>
                            <p className="text-sm text-muted-foreground">{selectedDocument.reviewedBy}</p>
                          </div>
                        )}
                        
                        {selectedDocument.notes && (
                          <div>
                            <h4 className="text-sm font-medium">Notes</h4>
                            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{selectedDocument.notes}</p>
                          </div>
                        )}
                      </>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
            
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsViewDialogOpen(false)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
      
      {/* Rejection Dialog */}
      <Dialog open={isRejectionDialogOpen} onOpenChange={setIsRejectionDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Document</DialogTitle>
            <DialogDescription>
              Please provide a reason for rejection. This will be visible to the user.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label htmlFor="notes" className="text-sm font-medium">
                Rejection Reason
              </label>
              <textarea
                id="notes"
                className="w-full min-h-[100px] p-2 border rounded-md"
                placeholder="Enter reason for rejection..."
                value={rejectionNote}
                onChange={(e) => setRejectionNote(e.target.value)}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsRejectionDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleRejectConfirm}
              disabled={!rejectionNote.trim()}
            >
              Reject Document
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
} 