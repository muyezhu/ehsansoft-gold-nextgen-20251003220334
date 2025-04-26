'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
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
  AlertCircle,
  Check,
  FileText,
  Filter,
  Search,
  Settings,
  Upload,
  RefreshCw,
  Eye,
  CheckCircle,
  XCircle,
  HelpCircle,
  FileQuestion,
  AlertTriangle,
} from 'lucide-react';

// Document classification types
export type DocumentCategory = 
  | 'id_card'
  | 'passport'
  | 'driving_license'
  | 'utility_bill'
  | 'bank_statement'
  | 'tax_document'
  | 'residence_permit'
  | 'selfie'
  | 'unknown';

export type ClassificationStatus = 
  | 'pending'
  | 'classified'
  | 'needs_review'
  | 'rejected';

export type ClassificationConfidence = 
  | 'high' 
  | 'medium' 
  | 'low';

interface ClassificationResult {
  id: string;
  documentId: string;
  documentName: string;
  userId: string;
  userName: string;
  category: DocumentCategory;
  detectedText?: string;
  confidence: ClassificationConfidence;
  status: ClassificationStatus;
  classifiedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  notes?: string;
  tags: string[];
}

// Mock data for demonstration
const MOCK_CLASSIFICATIONS: ClassificationResult[] = [
  {
    id: '1',
    documentId: 'doc-001',
    documentName: 'front_id.jpg',
    userId: 'user-001',
    userName: 'John Smith',
    category: 'id_card',
    detectedText: 'IDENTITY CARD\nName: John Smith\nDate of Birth: 15/04/1985\nExpiry: 12/09/2029',
    confidence: 'high',
    status: 'classified',
    classifiedAt: '2025-04-10T14:30:00Z',
    tags: ['front', 'verified']
  },
  {
    id: '2',
    documentId: 'doc-002',
    documentName: 'passport_scan.png',
    userId: 'user-002',
    userName: 'Sarah Johnson',
    category: 'passport',
    detectedText: 'PASSPORT\nSurname: Johnson\nGiven Names: Sarah\nNationality: British\nDate of Birth: 23/07/1990',
    confidence: 'high',
    status: 'classified',
    classifiedAt: '2025-04-11T09:15:00Z',
    tags: ['international', 'verified']
  },
  {
    id: '3',
    documentId: 'doc-003',
    documentName: 'document_001.jpg',
    userId: 'user-003',
    userName: 'Miguel Rodriguez',
    category: 'unknown',
    confidence: 'low',
    status: 'needs_review',
    classifiedAt: '2025-04-11T16:45:00Z',
    tags: ['unclear', 'review_required']
  },
  {
    id: '4',
    documentId: 'doc-004',
    documentName: 'utility_bill_march.pdf',
    userId: 'user-004',
    userName: 'Emma Thompson',
    category: 'utility_bill',
    detectedText: 'Electric Company Ltd\nBill Date: 15/03/2025\nCustomer: Emma Thompson\nAddress: 123 Main St',
    confidence: 'medium',
    status: 'classified',
    classifiedAt: '2025-04-12T11:20:00Z',
    tags: ['utility', 'address_proof']
  },
  {
    id: '5',
    documentId: 'doc-005',
    documentName: 'driving_license.jpg',
    userId: 'user-005',
    userName: 'David Wilson',
    category: 'driving_license',
    detectedText: 'DRIVING LICENSE\nName: David Wilson\nAddress: 45 Park Avenue\nLicense No: DL12345678',
    confidence: 'low',
    status: 'needs_review',
    classifiedAt: '2025-04-12T14:50:00Z',
    tags: ['id', 'blurry']
  }
];

// Mapping for document categories to display names
const DOCUMENT_CATEGORY_NAMES: Record<DocumentCategory, string> = {
  id_card: 'ID Card',
  passport: 'Passport',
  driving_license: 'Driving License',
  utility_bill: 'Utility Bill',
  bank_statement: 'Bank Statement',
  tax_document: 'Tax Document',
  residence_permit: 'Residence Permit',
  selfie: 'Selfie',
  unknown: 'Unknown Document'
};

// Mapping for confidence levels to badge variants
const CONFIDENCE_BADGE_VARIANT: Record<ClassificationConfidence, 'default' | 'secondary' | 'outline'> = {
  high: 'default',
  medium: 'secondary',
  low: 'outline'
};

// Mapping for status to badge variants
const STATUS_BADGE_VARIANT: Record<ClassificationStatus, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  classified: 'default',
  pending: 'secondary',
  needs_review: 'outline',
  rejected: 'destructive'
};

export function DocumentClassificationSystem() {
  const [classifications, setClassifications] = useState<ClassificationResult[]>(MOCK_CLASSIFICATIONS);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<ClassificationStatus | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<DocumentCategory | 'all'>('all');
  const [confidenceFilter, setConfidenceFilter] = useState<ClassificationConfidence | 'all'>('all');
  const [selectedClassification, setSelectedClassification] = useState<ClassificationResult | null>(null);
  const [activeTab, setActiveTab] = useState<'classifications' | 'settings'>('classifications');
  const [isTraining, setIsTraining] = useState(false);
  const [trainingProgress, setTrainingProgress] = useState(0);
  const [isAutoClassificationEnabled, setIsAutoClassificationEnabled] = useState(true);
  const [confidenceThreshold, setConfidenceThreshold] = useState(70);
  const [isReviewDialogOpen, setIsReviewDialogOpen] = useState(false);

  // Filter classifications based on search term and filters
  const filteredClassifications = classifications.filter(cls => {
    const matchesSearch = 
      cls.documentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      cls.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (cls.detectedText && cls.detectedText.toLowerCase().includes(searchTerm.toLowerCase())) ||
      cls.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesStatus = statusFilter === 'all' || cls.status === statusFilter;
    const matchesCategory = categoryFilter === 'all' || cls.category === categoryFilter;
    const matchesConfidence = confidenceFilter === 'all' || cls.confidence === confidenceFilter;
    
    return matchesSearch && matchesStatus && matchesCategory && matchesConfidence;
  });

  // Format date for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' at ' + date.toLocaleTimeString();
  };

  // Training the model
  const handleStartTraining = () => {
    setIsTraining(true);
    setTrainingProgress(0);
    
    // Simulated progress updates
    const interval = setInterval(() => {
      setTrainingProgress(prev => {
        const newProgress = prev + Math.floor(Math.random() * 10);
        if (newProgress >= 100) {
          clearInterval(interval);
          setTimeout(() => {
            setIsTraining(false);
            toast({
              title: "Model Training Complete",
              description: "The document classification model has been successfully updated.",
              variant: "default",
            });
          }, 500);
          return 100;
        }
        return newProgress;
      });
    }, 500);
  };

  // Handle document classification review
  const handleReviewClassification = (classification: ClassificationResult) => {
    setSelectedClassification(classification);
    setIsReviewDialogOpen(true);
  };

  // Update classification category
  const handleUpdateCategory = (classificationId: string, newCategory: DocumentCategory) => {
    setClassifications(prev => 
      prev.map(cls => 
        cls.id === classificationId 
          ? { 
              ...cls, 
              category: newCategory, 
              status: 'classified',
              reviewedAt: new Date().toISOString(),
              reviewedBy: 'Admin User' 
            } 
          : cls
      )
    );
    
    toast({
      title: "Classification Updated",
      description: `Document has been classified as ${DOCUMENT_CATEGORY_NAMES[newCategory]}`,
      variant: "default",
    });
    
    setIsReviewDialogOpen(false);
  };

  // Get badge for confidence level
  const getConfidenceBadge = (confidence: ClassificationConfidence) => {
    return (
      <Badge variant={CONFIDENCE_BADGE_VARIANT[confidence]}>
        {confidence.charAt(0).toUpperCase() + confidence.slice(1)}
      </Badge>
    );
  };

  // Get badge for status
  const getStatusBadge = (status: ClassificationStatus) => {
    const Icon = status === 'classified' 
      ? CheckCircle 
      : status === 'needs_review' 
      ? FileQuestion 
      : status === 'rejected'
      ? XCircle
      : AlertCircle;
    
    return (
      <Badge variant={STATUS_BADGE_VARIANT[status]}>
        <Icon className="h-3 w-3 mr-1" />
        {status.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Document Classification System</h2>
          <p className="text-muted-foreground">
            Automatically classify and manage KYC document types
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as any)} className="space-y-4">
        <TabsList>
          <TabsTrigger value="classifications">Classifications</TabsTrigger>
          <TabsTrigger value="settings">Model Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="classifications" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle>Document Classifications</CardTitle>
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
              <div className="flex flex-wrap gap-3 mt-3">
                <div>
                  <Label htmlFor="status-filter" className="text-xs">Status</Label>
                  <select
                    id="status-filter"
                    className="h-8 rounded-md border border-input px-3 py-1 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as any)}
                  >
                    <option value="all">All Statuses</option>
                    <option value="classified">Classified</option>
                    <option value="needs_review">Needs Review</option>
                    <option value="pending">Pending</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
                <div>
                  <Label htmlFor="category-filter" className="text-xs">Document Type</Label>
                  <select
                    id="category-filter"
                    className="h-8 rounded-md border border-input px-3 py-1 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value as any)}
                  >
                    <option value="all">All Types</option>
                    {Object.entries(DOCUMENT_CATEGORY_NAMES).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="confidence-filter" className="text-xs">Confidence</Label>
                  <select
                    id="confidence-filter"
                    className="h-8 rounded-md border border-input px-3 py-1 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    value={confidenceFilter}
                    onChange={(e) => setConfidenceFilter(e.target.value as any)}
                  >
                    <option value="all">All Levels</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Document</TableHead>
                    <TableHead>User</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Confidence</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Classified At</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredClassifications.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-6">
                        <div className="flex flex-col items-center justify-center text-muted-foreground">
                          <FileText className="h-8 w-8 mb-2" />
                          <p>No document classifications found</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredClassifications.map((classification) => (
                      <TableRow key={classification.id}>
                        <TableCell className="font-medium">{classification.documentName}</TableCell>
                        <TableCell>{classification.userName}</TableCell>
                        <TableCell>
                          {DOCUMENT_CATEGORY_NAMES[classification.category]}
                        </TableCell>
                        <TableCell>
                          {getConfidenceBadge(classification.confidence)}
                        </TableCell>
                        <TableCell>
                          {getStatusBadge(classification.status)}
                        </TableCell>
                        <TableCell>
                          {formatDate(classification.classifiedAt)}
                        </TableCell>
                        <TableCell>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => handleReviewClassification(classification)}
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            Review
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Review Dialog (in a real app, this would be a modal) */}
          {selectedClassification && isReviewDialogOpen && (
            <Card>
              <CardHeader>
                <CardTitle>Review Document Classification</CardTitle>
                <CardDescription>
                  Verify the document type and update if necessary
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <div className="font-medium mb-1">Document Information</div>
                    <div className="space-y-2">
                      <div className="grid grid-cols-3 text-sm">
                        <span className="text-muted-foreground">Name:</span>
                        <span className="col-span-2">{selectedClassification.documentName}</span>
                      </div>
                      <div className="grid grid-cols-3 text-sm">
                        <span className="text-muted-foreground">User:</span>
                        <span className="col-span-2">{selectedClassification.userName}</span>
                      </div>
                      <div className="grid grid-cols-3 text-sm">
                        <span className="text-muted-foreground">Current Category:</span>
                        <span className="col-span-2">{DOCUMENT_CATEGORY_NAMES[selectedClassification.category]}</span>
                      </div>
                      <div className="grid grid-cols-3 text-sm">
                        <span className="text-muted-foreground">Confidence:</span>
                        <span className="col-span-2">{getConfidenceBadge(selectedClassification.confidence)}</span>
                      </div>
                      <div className="grid grid-cols-3 text-sm">
                        <span className="text-muted-foreground">Status:</span>
                        <span className="col-span-2">{getStatusBadge(selectedClassification.status)}</span>
                      </div>
                      <div className="grid grid-cols-3 text-sm">
                        <span className="text-muted-foreground">Classified:</span>
                        <span className="col-span-2">{formatDate(selectedClassification.classifiedAt)}</span>
                      </div>
                      {selectedClassification.tags.length > 0 && (
                        <div className="grid grid-cols-3 text-sm">
                          <span className="text-muted-foreground">Tags:</span>
                          <div className="col-span-2 flex flex-wrap gap-1">
                            {selectedClassification.tags.map((tag, idx) => (
                              <Badge key={idx} variant="outline">{tag}</Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  <div>
                    <div className="font-medium mb-1">Detected Text</div>
                    <ScrollArea className="h-[200px] w-full rounded-md border p-4">
                      <div className="text-sm whitespace-pre-wrap">
                        {selectedClassification.detectedText || "No text detected in this document."}
                      </div>
                    </ScrollArea>
                  </div>
                </div>
                
                <Separator />
                
                <div>
                  <div className="font-medium mb-2">Update Classification</div>
                  <div className="grid grid-cols-2 gap-4">
                    {Object.entries(DOCUMENT_CATEGORY_NAMES).map(([value, label]) => (
                      <Button
                        key={value}
                        variant={selectedClassification.category === value ? "default" : "outline"}
                        className="justify-start"
                        onClick={() => handleUpdateCategory(selectedClassification.id, value as DocumentCategory)}
                      >
                        {selectedClassification.category === value && <Check className="h-4 w-4 mr-2" />}
                        {label}
                      </Button>
                    ))}
                  </div>
                </div>
              </CardContent>
              <CardFooter className="flex justify-between">
                <Button variant="outline" onClick={() => setIsReviewDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={() => handleUpdateCategory(selectedClassification.id, 'unknown')}>
                  Mark as Unknown
                </Button>
              </CardFooter>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="settings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Classification Model Settings</CardTitle>
              <CardDescription>
                Configure the document classification model and automation settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="auto-classification">Automatic Classification</Label>
                  <p className="text-sm text-muted-foreground">
                    Enable or disable automatic document classification
                  </p>
                </div>
                <Switch
                  id="auto-classification"
                  checked={isAutoClassificationEnabled}
                  onCheckedChange={setIsAutoClassificationEnabled}
                />
              </div>
              
              <div className="space-y-3">
                <div>
                  <Label htmlFor="confidence-threshold">Confidence Threshold ({confidenceThreshold}%)</Label>
                  <p className="text-sm text-muted-foreground">
                    Documents classified with confidence below this threshold will require manual review
                  </p>
                </div>
                <div className="flex items-center space-x-4">
                  <span className="text-sm">50%</span>
                  <Input
                    id="confidence-threshold"
                    type="range"
                    min="50"
                    max="95"
                    step="5"
                    value={confidenceThreshold}
                    onChange={(e) => setConfidenceThreshold(parseInt(e.target.value))}
                    className="mx-2"
                  />
                  <span className="text-sm">95%</span>
                </div>
              </div>
              
              <Separator />
              
              <div className="space-y-3">
                <div>
                  <Label>Model Training</Label>
                  <p className="text-sm text-muted-foreground">
                    Train the classification model with the latest document samples
                  </p>
                </div>
                
                {isTraining ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span>Training in progress...</span>
                      <span>{trainingProgress}%</span>
                    </div>
                    <Progress value={trainingProgress} />
                  </div>
                ) : (
                  <Button onClick={handleStartTraining}>
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Train Model
                  </Button>
                )}
                
                <div className="mt-2 rounded-md bg-muted p-3 text-sm">
                  <div className="font-medium">Last trained: April 10, 2025 at 3:45 PM</div>
                  <div className="text-muted-foreground">
                    Model version: 3.2.1 • Accuracy: 94.7% • Training samples: 1,250
                  </div>
                </div>
              </div>
              
              <Separator />
              
              <div className="space-y-3">
                <div>
                  <Label>Classification Categories</Label>
                  <p className="text-sm text-muted-foreground">
                    Manage document categories used by the classification system
                  </p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                  {Object.entries(DOCUMENT_CATEGORY_NAMES).map(([value, label]) => (
                    <div key={value} className="flex items-center justify-between p-2 border rounded-md">
                      <span>{label}</span>
                      {value !== 'unknown' && (
                        <Button variant="ghost" size="sm">
                          <Settings className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <Button variant="outline" className="w-full">
                Save Settings
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
} 