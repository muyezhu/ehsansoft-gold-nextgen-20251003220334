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
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { format } from 'date-fns';
import { User, Clock, FileText, Eye, ArrowRightLeft, Download, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Image } from '@/components/ui/image';

// Types for document version tracking
interface DocumentVersion {
  id: string;
  documentId: string;
  version: number;
  fileName: string;
  fileSize: number;
  mimeType: string;
  uploadedAt: Date;
  uploadedBy: {
    id: string;
    name: string;
    email: string;
  };
  status: 'pending' | 'approved' | 'rejected';
  reviewedAt?: Date;
  reviewedBy?: {
    id: string;
    name: string;
    email: string;
  };
  notes?: string;
  changes?: string[];
  url: string;
}

interface DocumentHistoryTrackerProps {
  documentId: string;
  className?: string;
}

const DocumentHistoryTracker: React.FC<DocumentHistoryTrackerProps> = ({ 
  documentId,
  className 
}) => {
  const [versions, setVersions] = useState<DocumentVersion[]>([]);
  const [selectedVersion, setSelectedVersion] = useState<DocumentVersion | null>(null);
  const [comparisonVersion, setComparisonVersion] = useState<DocumentVersion | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('history');
  const { toast } = useToast();

  useEffect(() => {
    const fetchDocumentHistory = async () => {
      try {
        setIsLoading(true);
        // In a real implementation, this would be an API call
        // fetch(`/api/kyc/documents/${documentId}/versions`)
        
        // Mock data for demonstration
        const mockVersions: DocumentVersion[] = [
          {
            id: 'v1',
            documentId,
            version: 1,
            fileName: 'passport.jpg',
            fileSize: 1240000,
            mimeType: 'image/jpeg',
            uploadedAt: new Date(2023, 5, 10),
            uploadedBy: {
              id: 'u1',
              name: 'John Doe',
              email: 'john@example.com'
            },
            status: 'approved',
            reviewedAt: new Date(2023, 5, 11),
            reviewedBy: {
              id: 'a1',
              name: 'Admin User',
              email: 'admin@example.com'
            },
            notes: 'Initial document upload',
            url: '/mock/documents/passport-v1.jpg'
          },
          {
            id: 'v2',
            documentId,
            version: 2,
            fileName: 'passport_updated.jpg',
            fileSize: 1350000,
            mimeType: 'image/jpeg',
            uploadedAt: new Date(2023, 7, 15),
            uploadedBy: {
              id: 'u1',
              name: 'John Doe',
              email: 'john@example.com'
            },
            status: 'approved',
            reviewedAt: new Date(2023, 7, 16),
            reviewedBy: {
              id: 'a2',
              name: 'Support Agent',
              email: 'support@example.com'
            },
            changes: ['Better image quality', 'Updated expiration date visible'],
            notes: 'Re-uploaded with better quality',
            url: '/mock/documents/passport-v2.jpg'
          },
          {
            id: 'v3',
            documentId,
            version: 3,
            fileName: 'passport_renewed.jpg',
            fileSize: 1420000,
            mimeType: 'image/jpeg',
            uploadedAt: new Date(2023, 11, 5),
            uploadedBy: {
              id: 'u1',
              name: 'John Doe',
              email: 'john@example.com'
            },
            status: 'pending',
            changes: ['Renewed passport document', 'Updated personal information'],
            url: '/mock/documents/passport-v3.jpg'
          }
        ];
        
        setVersions(mockVersions);
        if (mockVersions.length > 0) {
          setSelectedVersion(mockVersions[mockVersions.length - 1]);
        }
      } catch (error) {
        console.error('Failed to fetch document history:', error);
        toast({
          title: 'Error fetching document history',
          description: 'Could not load document version history. Please try again.',
          variant: 'destructive'
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchDocumentHistory();
  }, [documentId, toast]);

  const handleViewVersion = (version: DocumentVersion) => {
    setSelectedVersion(version);
    setActiveTab('view');
  };

  const handleCompareSelect = (version: DocumentVersion) => {
    if (!selectedVersion || selectedVersion.id === version.id) {
      toast({
        title: 'Invalid selection',
        description: 'Please select a different version to compare.',
        variant: 'destructive'
      });
      return;
    }
    
    setComparisonVersion(version);
    setActiveTab('compare');
  };

  const handleDownload = (version: DocumentVersion) => {
    // In a real implementation, this would download the file
    toast({
      title: 'Download started',
      description: `Downloading ${version.fileName}...`,
    });
    
    // Simulate download with a timeout
    setTimeout(() => {
      toast({
        title: 'Download complete',
        description: `${version.fileName} has been downloaded.`,
        variant: 'default'
      });
    }, 1500);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <Badge className="bg-green-500">Approved</Badge>;
      case 'rejected':
        return <Badge className="bg-red-500">Rejected</Badge>;
      case 'pending':
        return <Badge className="bg-yellow-500">Pending</Badge>;
      default:
        return <Badge className="bg-gray-500">Unknown</Badge>;
    }
  };

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Document Version History
        </CardTitle>
        <CardDescription>
          Track changes and updates to your KYC documents over time
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-4">
            <TabsTrigger value="history">History</TabsTrigger>
            <TabsTrigger value="view" disabled={!selectedVersion}>View</TabsTrigger>
            <TabsTrigger value="compare" disabled={!comparisonVersion}>Compare</TabsTrigger>
          </TabsList>
          
          <TabsContent value="history">
            {isLoading ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Version</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Size</TableHead>
                    <TableHead>Uploaded By</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {versions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        No document versions found
                      </TableCell>
                    </TableRow>
                  ) : (
                    versions.map((version) => (
                      <TableRow key={version.id}>
                        <TableCell>{version.version}</TableCell>
                        <TableCell>{format(version.uploadedAt, 'MMM d, yyyy')}</TableCell>
                        <TableCell>{getStatusBadge(version.status)}</TableCell>
                        <TableCell>{formatFileSize(version.fileSize)}</TableCell>
                        <TableCell>{version.uploadedBy.name}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => handleViewVersion(version)}
                            >
                              <Eye className="h-4 w-4 mr-1" /> View
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => handleCompareSelect(version)}
                              disabled={selectedVersion?.id === version.id}
                            >
                              <ArrowRightLeft className="h-4 w-4 mr-1" /> Compare
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => handleDownload(version)}
                            >
                              <Download className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            )}
          </TabsContent>
          
          <TabsContent value="view">
            {selectedVersion && (
              <div className="space-y-6">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-medium">
                      {selectedVersion.fileName} (Version {selectedVersion.version})
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {getStatusBadge(selectedVersion.status)}
                      <span className="ml-2">{formatFileSize(selectedVersion.fileSize)}</span>
                    </p>
                  </div>
                  <Button 
                    variant="outline" 
                    onClick={() => handleDownload(selectedVersion)}
                  >
                    <Download className="h-4 w-4 mr-2" /> Download
                  </Button>
                </div>
                
                <Separator />
                
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <h4 className="font-medium mb-2 flex items-center gap-1">
                      <Clock className="h-4 w-4" /> Upload Information
                    </h4>
                    <dl className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <dt className="text-muted-foreground">Uploaded on</dt>
                        <dd>{format(selectedVersion.uploadedAt, 'MMMM d, yyyy HH:mm')}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-muted-foreground">Uploaded by</dt>
                        <dd className="flex items-center gap-1">
                          <User className="h-3 w-3" /> {selectedVersion.uploadedBy.name}
                        </dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-muted-foreground">File type</dt>
                        <dd>{selectedVersion.mimeType}</dd>
                      </div>
                    </dl>
                  </div>
                  
                  {selectedVersion.reviewedAt && (
                    <div>
                      <h4 className="font-medium mb-2 flex items-center gap-1">
                        <User className="h-4 w-4" /> Review Information
                      </h4>
                      <dl className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <dt className="text-muted-foreground">Reviewed on</dt>
                          <dd>{format(selectedVersion.reviewedAt, 'MMMM d, yyyy HH:mm')}</dd>
                        </div>
                        {selectedVersion.reviewedBy && (
                          <div className="flex justify-between">
                            <dt className="text-muted-foreground">Reviewed by</dt>
                            <dd className="flex items-center gap-1">
                              <User className="h-3 w-3" /> {selectedVersion.reviewedBy.name}
                            </dd>
                          </div>
                        )}
                        <div className="flex justify-between">
                          <dt className="text-muted-foreground">Status</dt>
                          <dd>{getStatusBadge(selectedVersion.status)}</dd>
                        </div>
                      </dl>
                    </div>
                  )}
                </div>
                
                {(selectedVersion.notes || selectedVersion.changes) && (
                  <>
                    <Separator />
                    
                    <div>
                      {selectedVersion.notes && (
                        <div className="mb-4">
                          <h4 className="font-medium mb-2">Notes</h4>
                          <p className="text-sm">{selectedVersion.notes}</p>
                        </div>
                      )}
                      
                      {selectedVersion.changes && selectedVersion.changes.length > 0 && (
                        <div>
                          <h4 className="font-medium mb-2">Changes</h4>
                          <ul className="list-disc list-inside text-sm space-y-1">
                            {selectedVersion.changes.map((change, index) => (
                              <li key={index}>{change}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </>
                )}
                
                <Separator />
                
                <div>
                  <h4 className="font-medium mb-3">Document Preview</h4>
                  <div className="border rounded-lg overflow-hidden bg-gray-50 dark:bg-gray-900 flex justify-center items-center p-4 h-[400px]">
                    {selectedVersion.mimeType.startsWith('image/') ? (
                      <Image
                        src={selectedVersion.url}
                        alt={`Preview of ${selectedVersion.fileName}`}
                        width={800}
                        height={600}
                        className="max-h-full object-contain"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center text-muted-foreground">
                        <FileText className="h-20 w-20 mb-4" />
                        <p>Preview not available for this file type</p>
                        <Button 
                          variant="outline" 
                          className="mt-4"
                          onClick={() => handleDownload(selectedVersion)}
                        >
                          <Download className="h-4 w-4 mr-2" /> Download to view
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="compare">
            {selectedVersion && comparisonVersion && (
              <div className="space-y-6">
                <div className="flex justify-between items-start">
                  <h3 className="text-lg font-medium">
                    Comparing Version {comparisonVersion.version} with Version {selectedVersion.version}
                  </h3>
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      setComparisonVersion(null);
                      setActiveTab('view');
                    }}
                  >
                    Exit Comparison
                  </Button>
                </div>
                
                <Separator />
                
                <div className="grid gap-6 md:grid-cols-2">
                  <div>
                    <div className="mb-3 flex justify-between items-center">
                      <h4 className="font-medium">Version {comparisonVersion.version}</h4>
                      <Badge>{format(comparisonVersion.uploadedAt, 'MMM d, yyyy')}</Badge>
                    </div>
                    <div className="border rounded-lg overflow-hidden bg-gray-50 dark:bg-gray-900 flex justify-center items-center p-4 h-[350px]">
                      {comparisonVersion.mimeType.startsWith('image/') ? (
                        <Image
                          src={comparisonVersion.url}
                          alt={`Preview of ${comparisonVersion.fileName}`}
                          width={800}
                          height={600}
                          className="max-h-full object-contain"
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center text-muted-foreground">
                          <FileText className="h-16 w-16 mb-4" />
                          <p>Preview not available</p>
                        </div>
                      )}
                    </div>
                    <div className="mt-3">
                      <h5 className="text-sm font-medium mb-2">Document Details</h5>
                      <dl className="grid grid-cols-2 gap-2 text-sm">
                        <dt className="text-muted-foreground">Status</dt>
                        <dd>{getStatusBadge(comparisonVersion.status)}</dd>
                        <dt className="text-muted-foreground">File size</dt>
                        <dd>{formatFileSize(comparisonVersion.fileSize)}</dd>
                        <dt className="text-muted-foreground">Uploaded by</dt>
                        <dd>{comparisonVersion.uploadedBy.name}</dd>
                      </dl>
                    </div>
                  </div>
                  
                  <div>
                    <div className="mb-3 flex justify-between items-center">
                      <h4 className="font-medium">Version {selectedVersion.version}</h4>
                      <Badge>{format(selectedVersion.uploadedAt, 'MMM d, yyyy')}</Badge>
                    </div>
                    <div className="border rounded-lg overflow-hidden bg-gray-50 dark:bg-gray-900 flex justify-center items-center p-4 h-[350px]">
                      {selectedVersion.mimeType.startsWith('image/') ? (
                        <Image
                          src={selectedVersion.url}
                          alt={`Preview of ${selectedVersion.fileName}`}
                          width={800}
                          height={600}
                          className="max-h-full object-contain"
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center text-muted-foreground">
                          <FileText className="h-16 w-16 mb-4" />
                          <p>Preview not available</p>
                        </div>
                      )}
                    </div>
                    <div className="mt-3">
                      <h5 className="text-sm font-medium mb-2">Document Details</h5>
                      <dl className="grid grid-cols-2 gap-2 text-sm">
                        <dt className="text-muted-foreground">Status</dt>
                        <dd>{getStatusBadge(selectedVersion.status)}</dd>
                        <dt className="text-muted-foreground">File size</dt>
                        <dd>{formatFileSize(selectedVersion.fileSize)}</dd>
                        <dt className="text-muted-foreground">Uploaded by</dt>
                        <dd>{selectedVersion.uploadedBy.name}</dd>
                      </dl>
                    </div>
                  </div>
                </div>
                
                <Separator />
                
                {/* Changes summary */}
                <div>
                  <h4 className="font-medium mb-3">Changes Summary</h4>
                  {selectedVersion.changes && selectedVersion.changes.length > 0 ? (
                    <ul className="list-disc list-inside text-sm space-y-1">
                      {selectedVersion.changes.map((change, index) => (
                        <li key={index}>{change}</li>
                      ))}
                    </ul>
                  ) : (
                    <div className="flex items-center gap-2 text-yellow-500">
                      <AlertTriangle className="h-4 w-4" />
                      <p className="text-sm">No documented changes between these versions</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
      <CardFooter className="flex justify-between">
        <p className="text-xs text-muted-foreground">
          Document ID: {documentId}
        </p>
        <p className="text-xs text-muted-foreground">
          Total versions: {versions.length}
        </p>
      </CardFooter>
    </Card>
  );
};

export default DocumentHistoryTracker; 