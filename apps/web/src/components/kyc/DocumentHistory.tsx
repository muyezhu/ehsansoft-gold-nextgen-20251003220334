'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { 
  AlertCircle, 
  Calendar, 
  Clock, 
  Download, 
  Eye, 
  FileText, 
  RotateCcw,
  ArrowUpDown,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { DocumentHistoryEntry, DocumentVersion } from '@/lib/services/kyc/documentHistoryService';
import { DocumentComparison } from './DocumentComparison';
import { DocumentStatus } from '@/lib/services/kyc/documentWorkflow';
import { useToast } from '@/components/ui/use-toast';

interface DocumentHistoryProps {
  documentId: string;
}

// Mock service calls for demonstration
const fetchDocumentHistory = async (documentId: string): Promise<DocumentHistoryEntry[]> => {
  return [
    {
      id: 'hist_1',
      documentId,
      userId: 'user_123',
      action: 'created',
      timestamp: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'hist_2',
      documentId,
      userId: 'admin_456',
      action: 'viewed',
      timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'hist_3',
      documentId,
      userId: 'admin_456',
      action: 'status_changed',
      previousStatus: DocumentStatus.SUBMITTED,
      newStatus: DocumentStatus.UNDER_REVIEW,
      timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      notes: 'Starting review process'
    },
    {
      id: 'hist_4',
      documentId,
      userId: 'admin_789',
      action: 'status_changed',
      previousStatus: DocumentStatus.UNDER_REVIEW,
      newStatus: DocumentStatus.APPROVED,
      timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
      notes: 'Document meets all requirements'
    }
  ];
};

const fetchDocumentVersions = async (documentId: string): Promise<DocumentVersion[]> => {
  return [
    {
      id: 'ver_1',
      documentId,
      version: 1,
      fileUrl: 'https://placehold.co/600x400/png',
      fileHash: 'hash123',
      uploadedBy: 'user_123',
      uploadedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
      isCurrentVersion: false
    },
    {
      id: 'ver_2',
      documentId,
      version: 2,
      fileUrl: 'https://placehold.co/600x400/png',
      fileHash: 'hash456',
      uploadedBy: 'user_123',
      uploadedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      replacedVersion: 'ver_1',
      notes: 'Updated with clearer image',
      isCurrentVersion: true
    }
  ];
};

export function DocumentHistory({ documentId }: DocumentHistoryProps) {
  const [history, setHistory] = useState<DocumentHistoryEntry[]>([]);
  const [versions, setVersions] = useState<DocumentVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedVersion, setSelectedVersion] = useState<DocumentVersion | null>(null);
  const [compareMode, setCompareMode] = useState(false);
  const [versionToCompare, setVersionToCompare] = useState<DocumentVersion | null>(null);
  const { toast } = useToast();
  
  // Format date for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' at ' + date.toLocaleTimeString();
  };
  
  // Handle document download
  const handleDownloadDocument = async (version: DocumentVersion) => {
    try {
      // In a real implementation, this would call an API to get a download URL or blob
      console.log('Downloading document version:', version);
      
      // Create a history entry for this download
      const historyEntry: Omit<DocumentHistoryEntry, 'id' | 'timestamp'> = {
        documentId: version.documentId,
        userId: 'current_user', // In a real app, get the current user ID
        action: 'downloaded',
        notes: `Downloaded version ${version.version}`
      };
      
      // Mock download by opening the URL in a new tab or initiating a download
      // In a real implementation, you would create a blob and download it
      const link = document.createElement('a');
      link.href = version.fileUrl;
      link.download = `document_${documentId}_v${version.version}.pdf`;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast({
        title: "Document downloaded",
        description: `Version ${version.version} downloaded successfully`,
      });
      
      // Refresh history after download
      loadData();
    } catch (error) {
      console.error('Error downloading document:', error);
      toast({
        title: "Download failed",
        description: "There was an error downloading the document",
        variant: "destructive",
      });
    }
  };
  
  // Load document history and versions
  const loadData = async () => {
    setLoading(true);
    try {
      const [historyData, versionsData] = await Promise.all([
        fetchDocumentHistory(documentId),
        fetchDocumentVersions(documentId)
      ]);
      
      setHistory(historyData);
      setVersions(versionsData);
    } catch (error) {
      console.error('Error loading document history:', error);
      toast({
        title: "Error loading data",
        description: "Failed to load document history and versions",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };
  
  // Initial data load
  useEffect(() => {
    loadData();
  }, [documentId]);
  
  // Get icon for history action
  const getActionIcon = (action: string) => {
    switch (action) {
      case 'created':
        return <FileText className="h-4 w-4 text-blue-500" />;
      case 'updated':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'status_changed':
        return <AlertCircle className="h-4 w-4 text-purple-500" />;
      case 'viewed':
        return <Eye className="h-4 w-4 text-gray-500" />;
      case 'downloaded':
        return <Download className="h-4 w-4 text-green-500" />;
      case 'deleted':
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Calendar className="h-4 w-4" />;
    }
  };
  
  // Get formatted action description
  const getActionDescription = (entry: DocumentHistoryEntry) => {
    switch (entry.action) {
      case 'created':
        return 'Document created';
      case 'updated':
        return 'Document updated';
      case 'status_changed':
        return `Status changed from ${entry.previousStatus} to ${entry.newStatus}`;
      case 'viewed':
        return 'Document viewed';
      case 'downloaded':
        return 'Document downloaded';
      case 'deleted':
        return 'Document deleted';
      default:
        return entry.action;
    }
  };
  
  // Handle restore version
  const handleRestoreVersion = async (version: DocumentVersion) => {
    // In a real implementation, this would call the API to restore the version
    console.log('Restoring version:', version);
    alert(`Version ${version.version} would be restored in a real implementation.`);
  };
  
  // Handle comparing versions
  const handleCompareVersions = (version: DocumentVersion) => {
    if (compareMode) {
      setVersionToCompare(version);
      setCompareMode(false);
    } else {
      setSelectedVersion(version);
      setCompareMode(true);
    }
  };
  
  // Get the current (latest) version
  const currentVersion = versions.find(v => v.isCurrentVersion);
  
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Document History</CardTitle>
        <CardDescription>
          View the history and previous versions of this document
        </CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center items-center h-40">
            <p>Loading document history...</p>
          </div>
        ) : (
          <Tabs defaultValue="history">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="history">Activity History</TabsTrigger>
              <TabsTrigger value="versions">Document Versions</TabsTrigger>
            </TabsList>
            
            <TabsContent value="history" className="space-y-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Action</TableHead>
                    <TableHead>Timestamp</TableHead>
                    <TableHead>User</TableHead>
                    <TableHead>Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {history.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-4">
                        No history records found
                      </TableCell>
                    </TableRow>
                  ) : (
                    history.map((entry) => (
                      <TableRow key={entry.id}>
                        <TableCell>
                          <div className="flex items-center">
                            {getActionIcon(entry.action)}
                            <span className="ml-2">{getActionDescription(entry)}</span>
                          </div>
                        </TableCell>
                        <TableCell>{formatDate(entry.timestamp)}</TableCell>
                        <TableCell>{entry.userId}</TableCell>
                        <TableCell>{entry.notes || '-'}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TabsContent>
            
            <TabsContent value="versions" className="space-y-4">
              {versionToCompare && selectedVersion ? (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-medium">
                      Comparing Versions {selectedVersion.version} and {versionToCompare.version}
                    </h3>
                    <Button variant="outline" onClick={() => {
                      setVersionToCompare(null);
                      setSelectedVersion(null);
                    }}>
                      Back to Versions
                    </Button>
                  </div>
                  
                  <DocumentComparison
                    documentA={{
                      url: selectedVersion.fileUrl,
                      name: `Version ${selectedVersion.version}`,
                      type: 'Document'
                    }}
                    documentB={{
                      url: versionToCompare.fileUrl,
                      name: `Version ${versionToCompare.version}`,
                      type: 'Document'
                    }}
                  />
                </div>
              ) : (
                <div className="space-y-4">
                  {compareMode && selectedVersion && (
                    <div className="bg-blue-50 p-4 rounded-md mb-4">
                      <p className="text-blue-800">
                        Select another version to compare with Version {selectedVersion.version}
                      </p>
                      <Button 
                        variant="outline" 
                        className="mt-2"
                        onClick={() => {
                          setCompareMode(false);
                          setSelectedVersion(null);
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  )}
                  
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Version</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Uploaded By</TableHead>
                        <TableHead>Notes</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {versions.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-4">
                            No versions found
                          </TableCell>
                        </TableRow>
                      ) : (
                        versions.map((version) => (
                          <TableRow key={version.id}>
                            <TableCell>
                              <div className="flex items-center">
                                <span className="font-medium">v{version.version}</span>
                                {version.isCurrentVersion && (
                                  <span className="ml-2 px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                                    Current
                                  </span>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>{formatDate(version.uploadedAt)}</TableCell>
                            <TableCell>{version.uploadedBy}</TableCell>
                            <TableCell>{version.notes || '-'}</TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end space-x-2">
                                <Dialog>
                                  <DialogTrigger asChild>
                                    <Button variant="ghost" size="sm">
                                      <Eye className="h-4 w-4 mr-1" />
                                      View
                                    </Button>
                                  </DialogTrigger>
                                  <DialogContent className="max-w-4xl">
                                    <DialogHeader>
                                      <DialogTitle>Version {version.version}</DialogTitle>
                                      <DialogDescription>
                                        Uploaded {formatDate(version.uploadedAt)} by {version.uploadedBy}
                                      </DialogDescription>
                                    </DialogHeader>
                                    
                                    <div className="mt-4">
                                      <img
                                        src={version.fileUrl}
                                        alt={`Version ${version.version}`}
                                        className="max-w-full h-auto rounded-md"
                                      />
                                    </div>
                                    
                                    {version.notes && (
                                      <div className="mt-4">
                                        <h4 className="font-medium">Notes</h4>
                                        <p className="text-sm text-muted-foreground">{version.notes}</p>
                                      </div>
                                    )}
                                    
                                    <DialogFooter>
                                      <Button 
                                        variant="outline" 
                                        onClick={() => handleDownloadDocument(version)}
                                      >
                                        <Download className="h-4 w-4 mr-1" />
                                        Download
                                      </Button>
                                    </DialogFooter>
                                  </DialogContent>
                                </Dialog>
                                
                                <Button 
                                  variant="ghost" 
                                  size="sm"
                                  onClick={() => handleCompareVersions(version)}
                                  disabled={compareMode && selectedVersion?.id === version.id}
                                >
                                  <ArrowUpDown className="h-4 w-4 mr-1" />
                                  Compare
                                </Button>
                                
                                {!version.isCurrentVersion && (
                                  <Button 
                                    variant="ghost" 
                                    size="sm"
                                    onClick={() => handleRestoreVersion(version)}
                                  >
                                    <RotateCcw className="h-4 w-4 mr-1" />
                                    Restore
                                  </Button>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              )}
            </TabsContent>
          </Tabs>
        )}
      </CardContent>
    </Card>
  );
} 