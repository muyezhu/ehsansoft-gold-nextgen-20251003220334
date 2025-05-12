'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/components/ui/use-toast';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  FileText,
  History,
  Search,
  Filter,
  Eye,
  Clock,
  ArrowDownUp,
  Download,
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  XCircle,
  RotateCcw,
  AlertTriangle,
  File,
  FileCheck,
  Diff,
  User
} from 'lucide-react';

// Document version history types
interface DocumentVersion {
  id: string;
  documentId: string;
  documentName: string;
  versionNumber: number;
  uploadedAt: string;
  uploadedBy: string;
  fileSize: string;
  fileType: string;
  status: 'active' | 'archived' | 'rejected';
  changeReason?: string;
  verifiedAt?: string;
  verifiedBy?: string;
  checksumHash: string;
  thumbnailUrl?: string;
}

interface DocumentChange {
  id: string;
  documentId: string;
  versionIdFrom: string;
  versionIdTo: string;
  changedAt: string;
  changedBy: string;
  changeType: 'created' | 'updated' | 'replaced' | 'verified' | 'rejected';
  changeDescription: string;
  metadata?: {
    modifiedFields?: string[];
    qualityImprovement?: boolean;
    securityEnhancement?: boolean;
  };
}

// Mock data for demonstration
const MOCK_DOCUMENT_VERSIONS: DocumentVersion[] = [
  {
    id: 'version-001',
    documentId: 'doc-001',
    documentName: 'passport_scan.jpg',
    versionNumber: 1,
    uploadedAt: '2024-01-15T10:30:00Z',
    uploadedBy: 'John Smith',
    fileSize: '2.4 MB',
    fileType: 'image/jpeg',
    status: 'active',
    verifiedAt: '2024-01-15T14:20:00Z',
    verifiedBy: 'KYC Officer',
    checksumHash: 'a1b2c3d4e5f6g7h8i9j0',
    thumbnailUrl: '/thumbnails/passport_v1.jpg'
  },
  {
    id: 'version-002',
    documentId: 'doc-001',
    documentName: 'passport_scan_updated.jpg',
    versionNumber: 2,
    uploadedAt: '2024-02-10T09:15:00Z',
    uploadedBy: 'John Smith',
    fileSize: '2.6 MB',
    fileType: 'image/jpeg',
    status: 'active',
    changeReason: 'Better quality image',
    verifiedAt: '2024-02-10T11:45:00Z',
    verifiedBy: 'KYC Officer',
    checksumHash: 'k1l2m3n4o5p6q7r8s9t0',
    thumbnailUrl: '/thumbnails/passport_v2.jpg'
  },
  {
    id: 'version-003',
    documentId: 'doc-001',
    documentName: 'passport_scan_rejected.jpg',
    versionNumber: 3,
    uploadedAt: '2024-03-05T16:40:00Z',
    uploadedBy: 'John Smith',
    fileSize: '1.8 MB',
    fileType: 'image/jpeg',
    status: 'rejected',
    changeReason: 'Document expiry date unclear',
    checksumHash: 'u1v2w3x4y5z6a7b8c9d0',
    thumbnailUrl: '/thumbnails/passport_v3.jpg'
  },
  {
    id: 'version-004',
    documentId: 'doc-001',
    documentName: 'passport_scan_final.jpg',
    versionNumber: 4,
    uploadedAt: '2024-03-12T11:25:00Z',
    uploadedBy: 'John Smith',
    fileSize: '3.1 MB',
    fileType: 'image/jpeg',
    status: 'active',
    changeReason: 'Clearer image with visible expiry date',
    verifiedAt: '2024-03-12T14:10:00Z',
    verifiedBy: 'KYC Officer',
    checksumHash: 'e1f2g3h4i5j6k7l8m9n0',
    thumbnailUrl: '/thumbnails/passport_v4.jpg'
  }
];

const MOCK_DOCUMENT_CHANGES: DocumentChange[] = [
  {
    id: 'change-001',
    documentId: 'doc-001',
    versionIdFrom: '',
    versionIdTo: 'version-001',
    changedAt: '2024-01-15T10:30:00Z',
    changedBy: 'John Smith',
    changeType: 'created',
    changeDescription: 'Initial document upload'
  },
  {
    id: 'change-002',
    documentId: 'doc-001',
    versionIdFrom: 'version-001',
    versionIdTo: 'version-001',
    changedAt: '2024-01-15T14:20:00Z',
    changedBy: 'KYC Officer',
    changeType: 'verified',
    changeDescription: 'Document verified as valid and matching user details'
  },
  {
    id: 'change-003',
    documentId: 'doc-001',
    versionIdFrom: 'version-001',
    versionIdTo: 'version-002',
    changedAt: '2024-02-10T09:15:00Z',
    changedBy: 'John Smith',
    changeType: 'updated',
    changeDescription: 'Replaced with higher quality image',
    metadata: {
      qualityImprovement: true
    }
  },
  {
    id: 'change-004',
    documentId: 'doc-001',
    versionIdFrom: 'version-002',
    versionIdTo: 'version-002',
    changedAt: '2024-02-10T11:45:00Z',
    changedBy: 'KYC Officer',
    changeType: 'verified',
    changeDescription: 'Updated document verified'
  },
  {
    id: 'change-005',
    documentId: 'doc-001',
    versionIdFrom: 'version-002',
    versionIdTo: 'version-003',
    changedAt: '2024-03-05T16:40:00Z',
    changedBy: 'John Smith',
    changeType: 'updated',
    changeDescription: 'Attempted to replace document'
  },
  {
    id: 'change-006',
    documentId: 'doc-001',
    versionIdFrom: 'version-003',
    versionIdTo: 'version-003',
    changedAt: '2024-03-06T10:20:00Z',
    changedBy: 'KYC Officer',
    changeType: 'rejected',
    changeDescription: 'Document rejected due to unclear expiry date'
  },
  {
    id: 'change-007',
    documentId: 'doc-001',
    versionIdFrom: 'version-003',
    versionIdTo: 'version-004',
    changedAt: '2024-03-12T11:25:00Z',
    changedBy: 'John Smith',
    changeType: 'replaced',
    changeDescription: 'Uploaded new document with clearer expiry date',
    metadata: {
      qualityImprovement: true
    }
  },
  {
    id: 'change-008',
    documentId: 'doc-001',
    versionIdFrom: 'version-004',
    versionIdTo: 'version-004',
    changedAt: '2024-03-12T14:10:00Z',
    changedBy: 'KYC Officer',
    changeType: 'verified',
    changeDescription: 'Final document version verified'
  }
];

export function DocumentVersionHistory() {
  const [documentVersions, setDocumentVersions] = useState<DocumentVersion[]>(MOCK_DOCUMENT_VERSIONS);
  const [documentChanges, setDocumentChanges] = useState<DocumentChange[]>(MOCK_DOCUMENT_CHANGES);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'archived' | 'rejected'>('all');
  const [activeTab, setActiveTab] = useState<'versions' | 'changes' | 'comparison'>('versions');
  const [selectedVersion, setSelectedVersion] = useState<DocumentVersion | null>(null);
  const [comparisonVersions, setComparisonVersions] = useState<{
    oldVersion: DocumentVersion | null;
    newVersion: DocumentVersion | null;
  }>({
    oldVersion: null,
    newVersion: null
  });

  // Filter versions based on search term and status
  const filteredVersions = documentVersions.filter(version => {
    const matchesSearch = 
      version.documentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      version.uploadedBy.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (version.changeReason && version.changeReason.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesStatus = statusFilter === 'all' || version.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  // Filter changes based on search term
  const filteredChanges = documentChanges.filter(change =>
    change.changeDescription.toLowerCase().includes(searchTerm.toLowerCase()) ||
    change.changedBy.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Format date for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' at ' + date.toLocaleTimeString();
  };

  // Handle version selection
  const handleSelectVersion = (version: DocumentVersion) => {
    setSelectedVersion(version);
    setActiveTab('versions');
  };

  // Handle version selection for comparison
  const handleSelectForComparison = (version: DocumentVersion, position: 'old' | 'new') => {
    if (position === 'old') {
      setComparisonVersions({
        ...comparisonVersions,
        oldVersion: version
      });
    } else {
      setComparisonVersions({
        ...comparisonVersions,
        newVersion: version
      });
    }

    // Switch to comparison tab if both versions are selected
    if ((position === 'old' && comparisonVersions.newVersion) || 
        (position === 'new' && comparisonVersions.oldVersion)) {
      setActiveTab('comparison');
    }
  };

  // Get status badge
  const getStatusBadge = (status: 'active' | 'archived' | 'rejected') => {
    switch (status) {
      case 'active':
        return (
          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
            <CheckCircle className="h-3 w-3 mr-1" />
            Active
          </Badge>
        );
      case 'archived':
        return (
          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
            <History className="h-3 w-3 mr-1" />
            Archived
          </Badge>
        );
      case 'rejected':
        return (
          <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
            <XCircle className="h-3 w-3 mr-1" />
            Rejected
          </Badge>
        );
    }
  };

  // Get change type badge
  const getChangeTypeBadge = (changeType: 'created' | 'updated' | 'replaced' | 'verified' | 'rejected') => {
    switch (changeType) {
      case 'created':
        return (
          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
            <File className="h-3 w-3 mr-1" />
            Created
          </Badge>
        );
      case 'updated':
        return (
          <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
            <RotateCcw className="h-3 w-3 mr-1" />
            Updated
          </Badge>
        );
      case 'replaced':
        return (
          <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
            <ArrowDownUp className="h-3 w-3 mr-1" />
            Replaced
          </Badge>
        );
      case 'verified':
        return (
          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
            <FileCheck className="h-3 w-3 mr-1" />
            Verified
          </Badge>
        );
      case 'rejected':
        return (
          <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
            <AlertTriangle className="h-3 w-3 mr-1" />
            Rejected
          </Badge>
        );
    }
  };

  // Reset comparison
  const resetComparison = () => {
    setComparisonVersions({
      oldVersion: null,
      newVersion: null
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Document Version History</h2>
          <p className="text-muted-foreground">
            Track document changes and compare different versions
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as any)} className="space-y-4">
        <TabsList>
          <TabsTrigger value="versions">Versions</TabsTrigger>
          <TabsTrigger value="changes">Change History</TabsTrigger>
          <TabsTrigger value="comparison">Version Comparison</TabsTrigger>
        </TabsList>

        <TabsContent value="versions" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle>Document Versions</CardTitle>
                <div className="flex items-center space-x-2">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="search"
                      placeholder="Search versions..."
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
                  variant={statusFilter === 'active' ? 'default' : 'outline'} 
                  size="sm"
                  onClick={() => setStatusFilter('active')}
                  className={statusFilter === 'active' ? '' : 'text-green-700'}
                >
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Active
                </Button>
                <Button 
                  variant={statusFilter === 'archived' ? 'default' : 'outline'} 
                  size="sm"
                  onClick={() => setStatusFilter('archived')}
                  className={statusFilter === 'archived' ? '' : 'text-blue-700'}
                >
                  <History className="h-3 w-3 mr-1" />
                  Archived
                </Button>
                <Button 
                  variant={statusFilter === 'rejected' ? 'default' : 'outline'} 
                  size="sm"
                  onClick={() => setStatusFilter('rejected')}
                  className={statusFilter === 'rejected' ? '' : 'text-red-700'}
                >
                  <XCircle className="h-3 w-3 mr-1" />
                  Rejected
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Version</TableHead>
                    <TableHead>Document Name</TableHead>
                    <TableHead>Uploaded By</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>File Info</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredVersions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-6">
                        <div className="flex flex-col items-center justify-center text-muted-foreground">
                          <History className="h-8 w-8 mb-2" />
                          <p>No document versions found</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredVersions.map((version) => (
                      <TableRow key={version.id} className={selectedVersion?.id === version.id ? "bg-muted/50" : ""}>
                        <TableCell className="font-mono text-sm">v{version.versionNumber}</TableCell>
                        <TableCell>
                          <div className="font-medium">{version.documentName}</div>
                          {version.changeReason && (
                            <div className="text-xs text-muted-foreground">{version.changeReason}</div>
                          )}
                        </TableCell>
                        <TableCell>{version.uploadedBy}</TableCell>
                        <TableCell>{formatDate(version.uploadedAt)}</TableCell>
                        <TableCell>
                          <div className="text-sm">{version.fileSize}</div>
                          <div className="text-xs text-muted-foreground">{version.fileType}</div>
                        </TableCell>
                        <TableCell>{getStatusBadge(version.status)}</TableCell>
                        <TableCell>
                          <div className="flex space-x-2">
                            <Button variant="ghost" size="icon" title="View Document">
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" title="Download Document">
                              <Download className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" title="Select for Comparison" 
                              onClick={() => handleSelectForComparison(version, 'new')}>
                              <Diff className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="changes" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle>Document Change History</CardTitle>
                <div className="flex items-center space-x-2">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="search"
                      placeholder="Search changes..."
                      className="pl-8 w-[250px]"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date & Time</TableHead>
                    <TableHead>Changed By</TableHead>
                    <TableHead>Change Type</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Version Change</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredChanges.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-6">
                        <div className="flex flex-col items-center justify-center text-muted-foreground">
                          <History className="h-8 w-8 mb-2" />
                          <p>No document changes found</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredChanges.map((change) => (
                      <TableRow key={change.id}>
                        <TableCell>{formatDate(change.changedAt)}</TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <User className="h-4 w-4 text-muted-foreground" />
                            <span>{change.changedBy}</span>
                          </div>
                        </TableCell>
                        <TableCell>{getChangeTypeBadge(change.changeType)}</TableCell>
                        <TableCell>{change.changeDescription}</TableCell>
                        <TableCell>
                          {change.versionIdFrom ? (
                            <div className="flex items-center space-x-1 text-sm">
                              <span className="font-mono">v{documentVersions.find(v => v.id === change.versionIdFrom)?.versionNumber || '?'}</span>
                              <ArrowRight className="h-3 w-3" />
                              <span className="font-mono">v{documentVersions.find(v => v.id === change.versionIdTo)?.versionNumber || '?'}</span>
                            </div>
                          ) : (
                            <span className="font-mono">v{documentVersions.find(v => v.id === change.versionIdTo)?.versionNumber || '?'}</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {change.versionIdFrom && (
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => {
                                const oldVersion = documentVersions.find(v => v.id === change.versionIdFrom);
                                const newVersion = documentVersions.find(v => v.id === change.versionIdTo);
                                if (oldVersion && newVersion) {
                                  setComparisonVersions({
                                    oldVersion,
                                    newVersion
                                  });
                                  setActiveTab('comparison');
                                }
                              }}
                            >
                              <Diff className="h-4 w-4 mr-1" />
                              Compare Changes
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

        <TabsContent value="comparison" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Version Comparison</CardTitle>
              <CardDescription>
                Compare different versions of the document to see changes
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <h3 className="text-lg font-medium mb-2">Original Version</h3>
                  {comparisonVersions.oldVersion ? (
                    <div className="border rounded-md p-4 space-y-3">
                      <div className="flex justify-between items-center">
                        <div className="font-medium">v{comparisonVersions.oldVersion.versionNumber}: {comparisonVersions.oldVersion.documentName}</div>
                        <Button variant="ghost" size="icon" onClick={() => setComparisonVersions({...comparisonVersions, oldVersion: null})}>
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="aspect-video bg-muted rounded-md flex items-center justify-center">
                        <FileText className="h-10 w-10 text-muted-foreground" />
                      </div>
                      <div className="grid grid-cols-2 gap-y-1 text-sm">
                        <div className="text-muted-foreground">Uploaded:</div>
                        <div>{formatDate(comparisonVersions.oldVersion.uploadedAt)}</div>
                        
                        <div className="text-muted-foreground">By:</div>
                        <div>{comparisonVersions.oldVersion.uploadedBy}</div>
                        
                        <div className="text-muted-foreground">Status:</div>
                        <div>{getStatusBadge(comparisonVersions.oldVersion.status)}</div>
                        
                        <div className="text-muted-foreground">File Info:</div>
                        <div>{comparisonVersions.oldVersion.fileSize} • {comparisonVersions.oldVersion.fileType}</div>
                      </div>
                    </div>
                  ) : (
                    <div className="border rounded-md p-4 h-64 flex flex-col items-center justify-center text-muted-foreground">
                      <FileText className="h-10 w-10 mb-2" />
                      <p className="mb-4">Select a version to compare</p>
                      <Select onValueChange={(value) => {
                        const version = documentVersions.find(v => v.id === value);
                        if (version) setComparisonVersions({...comparisonVersions, oldVersion: version});
                      }}>
                        <SelectTrigger className="w-[200px]">
                          <SelectValue placeholder="Select version" />
                        </SelectTrigger>
                        <SelectContent>
                          {documentVersions.map(version => (
                            <SelectItem key={version.id} value={version.id}>
                              v{version.versionNumber}: {version.documentName}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
                <div>
                  <h3 className="text-lg font-medium mb-2">New Version</h3>
                  {comparisonVersions.newVersion ? (
                    <div className="border rounded-md p-4 space-y-3">
                      <div className="flex justify-between items-center">
                        <div className="font-medium">v{comparisonVersions.newVersion.versionNumber}: {comparisonVersions.newVersion.documentName}</div>
                        <Button variant="ghost" size="icon" onClick={() => setComparisonVersions({...comparisonVersions, newVersion: null})}>
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="aspect-video bg-muted rounded-md flex items-center justify-center">
                        <FileText className="h-10 w-10 text-muted-foreground" />
                      </div>
                      <div className="grid grid-cols-2 gap-y-1 text-sm">
                        <div className="text-muted-foreground">Uploaded:</div>
                        <div>{formatDate(comparisonVersions.newVersion.uploadedAt)}</div>
                        
                        <div className="text-muted-foreground">By:</div>
                        <div>{comparisonVersions.newVersion.uploadedBy}</div>
                        
                        <div className="text-muted-foreground">Status:</div>
                        <div>{getStatusBadge(comparisonVersions.newVersion.status)}</div>
                        
                        <div className="text-muted-foreground">File Info:</div>
                        <div>{comparisonVersions.newVersion.fileSize} • {comparisonVersions.newVersion.fileType}</div>
                      </div>
                    </div>
                  ) : (
                    <div className="border rounded-md p-4 h-64 flex flex-col items-center justify-center text-muted-foreground">
                      <FileText className="h-10 w-10 mb-2" />
                      <p className="mb-4">Select a version to compare</p>
                      <Select onValueChange={(value) => {
                        const version = documentVersions.find(v => v.id === value);
                        if (version) setComparisonVersions({...comparisonVersions, newVersion: version});
                      }}>
                        <SelectTrigger className="w-[200px]">
                          <SelectValue placeholder="Select version" />
                        </SelectTrigger>
                        <SelectContent>
                          {documentVersions.map(version => (
                            <SelectItem key={version.id} value={version.id}>
                              v{version.versionNumber}: {version.documentName}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
              </div>
              
              {comparisonVersions.oldVersion && comparisonVersions.newVersion && (
                <>
                  <Separator />
                  
                  <div>
                    <h3 className="text-lg font-medium mb-4">Changes</h3>
                    
                    {comparisonVersions.oldVersion.versionNumber < comparisonVersions.newVersion.versionNumber ? (
                      <div className="space-y-4">
                        <div className="p-4 border rounded-md bg-muted/30">
                          <h4 className="font-medium mb-2">Summary of Changes</h4>
                          <p>
                            {documentChanges.find(change => 
                              change.versionIdFrom === comparisonVersions.oldVersion?.id && 
                              change.versionIdTo === comparisonVersions.newVersion?.id
                            )?.changeDescription || 'Version updated with changes'}
                          </p>
                        </div>
                        
                        <div className="grid grid-cols-3 gap-4">
                          <div className="p-4 border rounded-md">
                            <div className="text-center text-muted-foreground mb-2">File Size</div>
                            <div className="flex justify-center items-center space-x-2">
                              <div className="text-sm">{comparisonVersions.oldVersion.fileSize}</div>
                              <ArrowRight className="h-4 w-4 text-muted-foreground" />
                              <div className="text-sm">{comparisonVersions.newVersion.fileSize}</div>
                            </div>
                          </div>
                          
                          <div className="p-4 border rounded-md">
                            <div className="text-center text-muted-foreground mb-2">Upload Date</div>
                            <div className="flex flex-col items-center">
                              <div className="text-xs">From: {new Date(comparisonVersions.oldVersion.uploadedAt).toLocaleDateString()}</div>
                              <div className="text-xs">To: {new Date(comparisonVersions.newVersion.uploadedAt).toLocaleDateString()}</div>
                            </div>
                          </div>
                          
                          <div className="p-4 border rounded-md">
                            <div className="text-center text-muted-foreground mb-2">Status</div>
                            <div className="flex justify-center">
                              {getStatusBadge(comparisonVersions.newVersion.status)}
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex justify-center">
                          <Button variant="outline" onClick={resetComparison}>
                            Reset Comparison
                          </Button>
                        </div>
                      </div>
                    ) : comparisonVersions.oldVersion.versionNumber > comparisonVersions.newVersion.versionNumber ? (
                      <div className="p-4 border border-yellow-200 rounded-md bg-yellow-50 text-yellow-800">
                        <div className="flex items-center">
                          <AlertTriangle className="h-5 w-5 mr-2" />
                          <div>
                            <h4 className="font-medium">Comparison Order Warning</h4>
                            <p className="text-sm">The "original" version is newer than the "new" version. Please select versions in chronological order for an accurate comparison.</p>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 border border-blue-200 rounded-md bg-blue-50 text-blue-800">
                        <div className="flex items-center">
                          <AlertTriangle className="h-5 w-5 mr-2" />
                          <div>
                            <h4 className="font-medium">Same Version Selected</h4>
                            <p className="text-sm">You've selected the same version for comparison. Please select different versions to see changes.</p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
} 