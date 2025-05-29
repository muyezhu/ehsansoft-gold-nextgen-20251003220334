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
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { 
  HistoryIcon, 
  Clock, 
  FileText, 
  Eye,
  Download,
  ArrowLeftRight,
  User,
  CheckCircle,
  AlertTriangle
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

// Types for document version history
interface DocumentVersion {
  id: string;
  documentId: string;
  versionNumber: number;
  filename: string;
  fileSize: number; // in bytes
  fileType: string; // e.g., 'image/jpeg', 'application/pdf'
  uploadedAt: Date;
  uploadedBy: {
    id: string;
    name: string;
  };
  status: 'pending' | 'approved' | 'rejected';
  reviewedBy?: {
    id: string;
    name: string;
  };
  reviewedAt?: Date;
  reviewNotes?: string;
  changes?: string[];
  thumbnailUrl?: string;
}

interface DocumentMetadata {
  id: string;
  type: 'passport' | 'id_card' | 'drivers_license' | 'utility_bill' | 'bank_statement' | 'other';
  displayName: string;
  description?: string;
  currentVersion: number;
  totalVersions: number;
  createdAt: Date;
  lastUpdatedAt: Date;
  expiryDate?: Date;
  isVerified: boolean;
}

interface DocumentHistoryTrackingProps {
  documentId?: string;
  className?: string;
}

export const DocumentHistoryTracking: React.FC<DocumentHistoryTrackingProps> = ({ 
  documentId,
  className 
}) => {
  const [activeTab, setActiveTab] = useState<string>('versions');
  const [selectedDocument, setSelectedDocument] = useState<string | null>(documentId || null);
  const [documentList, setDocumentList] = useState<DocumentMetadata[]>([]);
  const [versionHistory, setVersionHistory] = useState<DocumentVersion[]>([]);
  const [selectedVersions, setSelectedVersions] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  // Fetch document list if no documentId is provided
  useEffect(() => {
    if (!documentId) {
      fetchDocumentList();
    }
  }, [documentId]);

  // Fetch version history when a document is selected
  useEffect(() => {
    if (selectedDocument) {
      fetchVersionHistory(selectedDocument);
    }
  }, [selectedDocument]);

  // Fetch document list
  const fetchDocumentList = async () => {
    setLoading(true);
    try {
      // In a real implementation, this would be an API call
      // Mock data for now
      await new Promise(resolve => setTimeout(resolve, 800));
      
      const mockDocuments: DocumentMetadata[] = generateMockDocuments(5);
      setDocumentList(mockDocuments);
      
      // Auto-select the first document if none is selected
      if (!selectedDocument && mockDocuments.length > 0) {
        setSelectedDocument(mockDocuments[0].id);
      }
    } catch (error) {
      console.error('Error fetching document list:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch version history for a document
  const fetchVersionHistory = async (docId: string) => {
    setLoading(true);
    try {
      // In a real implementation, this would be an API call
      // Mock data for now
      await new Promise(resolve => setTimeout(resolve, 600));
      
      const mockVersions: DocumentVersion[] = generateMockVersions(docId, 8);
      setVersionHistory(mockVersions);
    } catch (error) {
      console.error('Error fetching version history:', error);
    } finally {
      setLoading(false);
    }
  };

  // Helper to generate mock documents
  const generateMockDocuments = (count: number): DocumentMetadata[] => {
    const documentTypes: ('passport' | 'id_card' | 'drivers_license' | 'utility_bill' | 'bank_statement' | 'other')[] = 
      ['passport', 'id_card', 'drivers_license', 'utility_bill', 'bank_statement', 'other'];
    
    const documents: DocumentMetadata[] = [];
    
    for (let i = 0; i < count; i++) {
      const type = documentTypes[Math.floor(Math.random() * documentTypes.length)];
      const createdAt = new Date();
      createdAt.setDate(createdAt.getDate() - Math.floor(Math.random() * 365));
      
      const lastUpdatedAt = new Date(createdAt);
      lastUpdatedAt.setDate(lastUpdatedAt.getDate() + Math.floor(Math.random() * 30));
      
      const expiryDate = new Date();
      expiryDate.setFullYear(expiryDate.getFullYear() + Math.floor(1 + Math.random() * 5));
      
      const totalVersions = Math.floor(1 + Math.random() * 10);
      
      documents.push({
        id: `DOC-${1000 + i}`,
        type,
        displayName: getDocumentDisplayName(type),
        description: `User verification document ${i+1}`,
        currentVersion: totalVersions,
        totalVersions,
        createdAt,
        lastUpdatedAt,
        expiryDate: Math.random() > 0.3 ? expiryDate : undefined,
        isVerified: Math.random() > 0.2
      });
    }
    
    return documents;
  };

  // Helper to generate mock version history
  const generateMockVersions = (docId: string, count: number): DocumentVersion[] => {
    const versions: DocumentVersion[] = [];
    const fileTypes = ['image/jpeg', 'image/png', 'application/pdf'];
    const statuses: ('pending' | 'approved' | 'rejected')[] = ['pending', 'approved', 'rejected'];
    
    const documentMetadata = documentList.find(doc => doc.id === docId);
    const baseDate = documentMetadata?.createdAt || new Date();
    
    for (let i = count; i >= 1; i--) {
      const uploadedAt = new Date(baseDate);
      uploadedAt.setDate(uploadedAt.getDate() + (count - i) * 3);
      
      let reviewedAt: Date | undefined;
      if (i < count) {
        reviewedAt = new Date(uploadedAt);
        reviewedAt.setHours(reviewedAt.getHours() + Math.floor(Math.random() * 48));
      }
      
      const status = i === count ? 
        (Math.random() > 0.7 ? 'pending' : 'approved') : 
        statuses[Math.floor(Math.random() * statuses.length)];
      
      const version: DocumentVersion = {
        id: `VER-${docId}-${i}`,
        documentId: docId,
        versionNumber: i,
        filename: `document_${docId}_v${i}.${i % 2 === 0 ? 'pdf' : 'jpg'}`,
        fileSize: Math.floor(100000 + Math.random() * 9000000), // 100KB to 9MB
        fileType: fileTypes[Math.floor(Math.random() * fileTypes.length)],
        uploadedAt,
        uploadedBy: {
          id: `USR-${1000 + Math.floor(Math.random() * 1000)}`,
          name: `User ${1000 + Math.floor(Math.random() * 1000)}`
        },
        status,
        thumbnailUrl: `https://placehold.co/300x200?text=Doc+V${i}`,
        changes: i > 1 ? [
          'Updated personal information',
          'Improved image quality',
          'Fixed document expiration date'
        ].slice(0, Math.floor(1 + Math.random() * 3)) : undefined
      };
      
      if (status !== 'pending') {
        version.reviewedBy = {
          id: `ADM-${100 + Math.floor(Math.random() * 100)}`,
          name: `Admin ${100 + Math.floor(Math.random() * 100)}`
        };
        version.reviewedAt = reviewedAt;
        
        if (status === 'rejected') {
          version.reviewNotes = 'Document quality insufficient. Please resubmit with higher resolution.';
        }
      }
      
      versions.push(version);
    }
    
    return versions.sort((a, b) => b.versionNumber - a.versionNumber);
  };

  // Helper to get display name for document type
  const getDocumentDisplayName = (type: string): string => {
    switch(type) {
      case 'passport': return 'Passport';
      case 'id_card': return 'ID Card';
      case 'drivers_license': return 'Driver\'s License';
      case 'utility_bill': return 'Utility Bill';
      case 'bank_statement': return 'Bank Statement';
      default: return 'Other Document';
    }
  };

  // Format file size for display
  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  // Toggle version selection for comparison
  const toggleVersionSelection = (versionId: string) => {
    setSelectedVersions(prev => {
      if (prev.includes(versionId)) {
        return prev.filter(id => id !== versionId);
      } else if (prev.length < 2) {
        return [...prev, versionId];
      }
      return prev;
    });
  };

  // View specific version
  const viewVersion = (version: DocumentVersion) => {
    console.log('Viewing version:', version);
    // In a real app, this would open a modal or navigate to a document viewer
    alert(`Viewing ${version.filename} (Version ${version.versionNumber})`);
  };

  // Download specific version
  const downloadVersion = (version: DocumentVersion) => {
    console.log('Downloading version:', version);
    // In a real app, this would trigger a download
    alert(`Downloading ${version.filename} (Version ${version.versionNumber})`);
  };

  // Compare selected versions
  const compareVersions = () => {
    if (selectedVersions.length !== 2) {
      alert('Please select exactly two versions to compare');
      return;
    }
    
    const v1 = versionHistory.find(v => v.id === selectedVersions[0]);
    const v2 = versionHistory.find(v => v.id === selectedVersions[1]);
    
    console.log('Comparing versions:', v1, v2);
    // In a real app, this would open a comparison view
    alert(`Comparing Version ${v1?.versionNumber} with Version ${v2?.versionNumber}`);
  };

  // Get the current document metadata
  const currentDocument = documentList.find(doc => doc.id === selectedDocument);

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center">
            <HistoryIcon className="mr-2 h-6 w-6" />
            Document History & Version Tracking
          </div>
          {selectedVersions.length === 2 && (
            <Button 
              variant="outline" 
              size="sm" 
              onClick={compareVersions}
              className="flex items-center"
            >
              <ArrowLeftRight className="h-4 w-4 mr-1" />
              Compare Selected
            </Button>
          )}
        </CardTitle>
        <CardDescription>
          Track document changes, view version history, and compare different document versions
        </CardDescription>
      </CardHeader>
      
      <CardContent>
        {!documentId && documentList.length > 0 && (
          <div className="mb-6">
            <h3 className="text-sm font-medium mb-2">Select Document</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {documentList.map(doc => (
                <Button
                  key={doc.id}
                  variant={selectedDocument === doc.id ? "default" : "outline"}
                  className="justify-start overflow-hidden text-ellipsis whitespace-nowrap"
                  onClick={() => setSelectedDocument(doc.id)}
                >
                  <FileText className="h-4 w-4 mr-2" />
                  {doc.displayName}
                  {doc.isVerified && (
                    <CheckCircle className="h-3 w-3 ml-2 text-green-500" />
                  )}
                </Button>
              ))}
            </div>
          </div>
        )}
        
        {currentDocument && (
          <div className="mb-6 p-4 border rounded-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-xl font-bold">{currentDocument.displayName}</h2>
                <p className="text-sm text-muted-foreground">{currentDocument.description || 'No description'}</p>
              </div>
              
              <div className="flex items-center gap-2">
                <Badge variant={currentDocument.isVerified ? "default" : "outline"}>
                  {currentDocument.isVerified ? 'Verified' : 'Unverified'}
                </Badge>
                
                {currentDocument.expiryDate && (
                  <Badge variant={new Date() > currentDocument.expiryDate ? "destructive" : "outline"}>
                    {new Date() > currentDocument.expiryDate 
                      ? 'Expired' 
                      : `Expires: ${currentDocument.expiryDate.toLocaleDateString()}`}
                  </Badge>
                )}
              </div>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">Created: </span>
                <span>{currentDocument.createdAt.toLocaleDateString()}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Last Updated: </span>
                <span>{currentDocument.lastUpdatedAt.toLocaleDateString()}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Versions: </span>
                <span>{currentDocument.totalVersions}</span>
              </div>
            </div>
          </div>
        )}
        
        <Tabs defaultValue="versions" value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="versions">Version History</TabsTrigger>
            <TabsTrigger value="changelog">Changelog</TabsTrigger>
            <TabsTrigger value="audit">Audit Trail</TabsTrigger>
          </TabsList>
          
          <TabsContent value="versions">
            {loading ? (
              <div className="flex justify-center py-10">Loading version history...</div>
            ) : versionHistory.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
                {versionHistory.map((version) => (
                  <Card key={version.id} className="overflow-hidden">
                    <div className="relative">
                      <div 
                        className="h-40 bg-gray-100 flex items-center justify-center"
                        style={{ 
                          backgroundImage: version.thumbnailUrl ? `url(${version.thumbnailUrl})` : undefined,
                          backgroundSize: 'cover',
                          backgroundPosition: 'center'
                        }}
                      >
                        {!version.thumbnailUrl && (
                          <FileText className="h-16 w-16 text-gray-400" />
                        )}
                        
                        <div className="absolute top-2 right-2">
                          <input 
                            type="checkbox" 
                            checked={selectedVersions.includes(version.id)}
                            onChange={() => toggleVersionSelection(version.id)}
                            className="h-5 w-5"
                          />
                        </div>
                        
                        <div className="absolute top-2 left-2">
                          <Badge variant={
                            version.status === 'approved' ? "success" :
                            version.status === 'rejected' ? "destructive" : "outline"
                          }>
                            {version.status === 'approved' ? 'Approved' :
                             version.status === 'rejected' ? 'Rejected' : 'Pending'}
                          </Badge>
                        </div>
                      </div>
                    </div>
                    
                    <CardContent className="pt-4">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-semibold">Version {version.versionNumber}</h3>
                        <span className="text-xs text-muted-foreground">
                          {formatDistanceToNow(version.uploadedAt, { addSuffix: true })}
                        </span>
                      </div>
                      
                      <div className="text-sm mb-2">
                        <div className="flex items-center">
                          <User className="h-3 w-3 mr-1" />
                          <span className="text-muted-foreground mr-1">By:</span>
                          <span>{version.uploadedBy.name}</span>
                        </div>
                        
                        {version.reviewedBy && (
                          <div className="flex items-center mt-1">
                            <User className="h-3 w-3 mr-1" />
                            <span className="text-muted-foreground mr-1">Reviewed:</span>
                            <span>{version.reviewedBy.name}</span>
                          </div>
                        )}
                      </div>
                      
                      <div className="flex items-center text-xs text-muted-foreground mb-3">
                        <span>{version.fileType.split('/')[1].toUpperCase()}</span>
                        <span className="mx-2">•</span>
                        <span>{formatFileSize(version.fileSize)}</span>
                      </div>
                      
                      {version.reviewNotes && (
                        <div className="mb-3 p-2 bg-red-50 text-red-800 rounded-sm text-xs">
                          <AlertTriangle className="h-3 w-3 inline mr-1" />
                          {version.reviewNotes}
                        </div>
                      )}
                    </CardContent>
                    
                    <CardFooter className="flex justify-between pt-0">
                      <Button variant="outline" size="sm" onClick={() => viewVersion(version)}>
                        <Eye className="h-4 w-4 mr-1" /> View
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => downloadVersion(version)}>
                        <Download className="h-4 w-4 mr-1" /> Download
                      </Button>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="flex justify-center py-10 text-muted-foreground">
                No version history available
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="changelog">
            {loading ? (
              <div className="flex justify-center py-10">Loading changelog...</div>
            ) : versionHistory.length > 0 ? (
              <div className="mt-4">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Version</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>User</TableHead>
                      <TableHead>Changes</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {versionHistory
                      .filter(version => version.versionNumber > 1 || version.changes)
                      .map((version) => (
                        <TableRow key={version.id}>
                          <TableCell>v{version.versionNumber}</TableCell>
                          <TableCell>{version.uploadedAt.toLocaleDateString()}</TableCell>
                          <TableCell>{version.uploadedBy.name}</TableCell>
                          <TableCell>
                            {version.changes && version.changes.length > 0 ? (
                              <ul className="list-disc list-inside text-sm">
                                {version.changes.map((change, idx) => (
                                  <li key={idx}>{change}</li>
                                ))}
                              </ul>
                            ) : (
                              <span className="text-muted-foreground">Initial version</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge variant={
                              version.status === 'approved' ? "success" :
                              version.status === 'rejected' ? "destructive" : "outline"
                            }>
                              {version.status === 'approved' ? 'Approved' :
                               version.status === 'rejected' ? 'Rejected' : 'Pending'}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="flex justify-center py-10 text-muted-foreground">
                No changelog available
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="audit">
            {loading ? (
              <div className="flex justify-center py-10">Loading audit trail...</div>
            ) : versionHistory.length > 0 ? (
              <div className="mt-4">
                <Accordion type="single" collapsible className="w-full">
                  {versionHistory.map((version) => (
                    <AccordionItem key={version.id} value={version.id}>
                      <AccordionTrigger className="hover:no-underline">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">v{version.versionNumber}</Badge>
                          <span className="font-medium">
                            {version.status === 'approved' ? 'Approved' :
                             version.status === 'rejected' ? 'Rejected' : 'Uploaded'}
                          </span>
                          <span className="text-muted-foreground text-sm">
                            {version.uploadedAt.toLocaleDateString()}
                          </span>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent>
                        <div className="space-y-4 pl-4 border-l-2 border-gray-200">
                          <div className="flex items-start gap-3">
                            <Clock className="h-4 w-4 mt-0.5 text-blue-500" />
                            <div>
                              <p className="font-medium">Document Uploaded</p>
                              <p className="text-sm text-muted-foreground">
                                {version.uploadedAt.toLocaleString()} by {version.uploadedBy.name}
                              </p>
                              <p className="text-xs">{version.filename} ({formatFileSize(version.fileSize)})</p>
                            </div>
                          </div>
                          
                          {version.changes && version.changes.length > 0 && (
                            <div className="flex items-start gap-3">
                              <FileText className="h-4 w-4 mt-0.5 text-green-500" />
                              <div>
                                <p className="font-medium">Changes Made</p>
                                <ul className="list-disc list-inside text-sm">
                                  {version.changes.map((change, idx) => (
                                    <li key={idx}>{change}</li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                          )}
                          
                          {version.reviewedBy && version.reviewedAt && (
                            <div className="flex items-start gap-3">
                              <Eye className="h-4 w-4 mt-0.5 text-purple-500" />
                              <div>
                                <p className="font-medium">Document Reviewed</p>
                                <p className="text-sm text-muted-foreground">
                                  {version.reviewedAt.toLocaleString()} by {version.reviewedBy.name}
                                </p>
                                {version.reviewNotes && (
                                  <p className="text-sm mt-1 p-2 bg-red-50 text-red-800 rounded-sm">
                                    {version.reviewNotes}
                                  </p>
                                )}
                              </div>
                            </div>
                          )}
                          
                          {version.status !== 'pending' && (
                            <div className="flex items-start gap-3">
                              {version.status === 'approved' ? (
                                <CheckCircle className="h-4 w-4 mt-0.5 text-green-500" />
                              ) : (
                                <AlertTriangle className="h-4 w-4 mt-0.5 text-red-500" />
                              )}
                              <div>
                                <p className="font-medium">
                                  Document {version.status === 'approved' ? 'Approved' : 'Rejected'}
                                </p>
                                {version.reviewedAt && (
                                  <p className="text-sm text-muted-foreground">
                                    {version.reviewedAt.toLocaleString()}
                                  </p>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </div>
            ) : (
              <div className="flex justify-center py-10 text-muted-foreground">
                No audit trail available
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
      
      <CardFooter className="border-t pt-6 flex justify-between flex-wrap gap-2">
        <p className="text-sm text-muted-foreground">
          Showing {versionHistory.length} versions of document {currentDocument?.displayName || ''}
        </p>
        
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => fetchVersionHistory(selectedDocument!)}>
            Refresh
          </Button>
          
          {selectedVersions.length === 2 && (
            <Button variant="default" size="sm" onClick={compareVersions}>
              <ArrowLeftRight className="h-4 w-4 mr-1" />
              Compare Selected
            </Button>
          )}
        </div>
      </CardFooter>
    </Card>
  );
};

export default DocumentHistoryTracking; 