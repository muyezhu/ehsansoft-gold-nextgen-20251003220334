'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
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
  FileText,
  Upload,
  RefreshCw,
  Check,
  X,
  CheckCircle,
  AlertTriangle,
  Search,
  Filter,
  Eye,
} from 'lucide-react';

// Document template types
interface DocumentTemplate {
  id: string;
  name: string;
  description: string;
  country: string;
  documentType: string;
  version: string;
  createdAt: string;
  updatedAt: string;
  status: 'active' | 'inactive' | 'draft';
  matchPoints: MatchPoint[];
  sampleImageUrl: string;
}

interface MatchPoint {
  id: string;
  name: string;
  type: 'text' | 'field' | 'pattern' | 'layout' | 'security_feature';
  x: number;
  y: number;
  width: number;
  height: number;
  expectedValue?: string;
  required: boolean;
}

interface ValidationResult {
  id: string;
  documentId: string;
  templateId: string;
  templateName: string;
  documentName: string;
  userId: string;
  userName: string;
  status: 'valid' | 'invalid' | 'needs_review';
  score: number;
  validatedAt: string;
  matchDetails: {
    matchPointId: string;
    name: string;
    expected?: string;
    actual?: string;
    matched: boolean;
    confidence: number;
  }[];
}

// Mock data for demonstration
const MOCK_TEMPLATES: DocumentTemplate[] = [
  {
    id: 'template-001',
    name: 'US Passport',
    description: 'United States passport template (2023 version)',
    country: 'United States',
    documentType: 'passport',
    version: '2023',
    createdAt: '2024-12-15T10:00:00Z',
    updatedAt: '2025-01-20T14:30:00Z',
    status: 'active',
    matchPoints: [
      {
        id: 'mp-001',
        name: 'Document Type',
        type: 'text',
        x: 10,
        y: 10,
        width: 100,
        height: 30,
        expectedValue: 'PASSPORT',
        required: true
      },
      {
        id: 'mp-002',
        name: 'MRZ Zone',
        type: 'pattern',
        x: 10,
        y: 200,
        width: 400,
        height: 40,
        required: true
      },
      {
        id: 'mp-003',
        name: 'Photo Area',
        type: 'layout',
        x: 300,
        y: 100,
        width: 200,
        height: 250,
        required: true
      }
    ],
    sampleImageUrl: '/sample-templates/us-passport.jpg'
  },
  {
    id: 'template-002',
    name: 'UK Driver License',
    description: 'United Kingdom driving license template',
    country: 'United Kingdom',
    documentType: 'driving_license',
    version: '2022',
    createdAt: '2024-11-05T09:30:00Z',
    updatedAt: '2025-02-10T11:20:00Z',
    status: 'active',
    matchPoints: [
      {
        id: 'mp-004',
        name: 'DVLA Logo',
        type: 'layout',
        x: 20,
        y: 20,
        width: 80,
        height: 40,
        required: true
      },
      {
        id: 'mp-005',
        name: 'License Number Format',
        type: 'pattern',
        x: 100,
        y: 150,
        width: 250,
        height: 30,
        required: true
      },
      {
        id: 'mp-006',
        name: 'Security Hologram',
        type: 'security_feature',
        x: 400,
        y: 100,
        width: 100,
        height: 100,
        required: false
      }
    ],
    sampleImageUrl: '/sample-templates/uk-license.jpg'
  },
  {
    id: 'template-003',
    name: 'German ID Card',
    description: 'German national identity card template',
    country: 'Germany',
    documentType: 'id_card',
    version: '2021',
    createdAt: '2024-10-22T14:00:00Z',
    updatedAt: '2025-03-01T09:45:00Z',
    status: 'active',
    matchPoints: [
      {
        id: 'mp-007',
        name: 'Federal Eagle',
        type: 'layout',
        x: 30,
        y: 30,
        width: 60,
        height: 60,
        required: true
      },
      {
        id: 'mp-008',
        name: 'Document Title',
        type: 'text',
        x: 100,
        y: 40,
        width: 200,
        height: 30,
        expectedValue: 'PERSONALAUSWEIS',
        required: true
      },
      {
        id: 'mp-009',
        name: 'Chip Location',
        type: 'layout',
        x: 350,
        y: 50,
        width: 80,
        height: 80,
        required: true
      }
    ],
    sampleImageUrl: '/sample-templates/german-id.jpg'
  }
];

const MOCK_VALIDATIONS: ValidationResult[] = [
  {
    id: 'validation-001',
    documentId: 'doc-001',
    templateId: 'template-001',
    templateName: 'US Passport',
    documentName: 'john_passport.jpg',
    userId: 'user-001',
    userName: 'John Smith',
    status: 'valid',
    score: 95,
    validatedAt: '2025-04-10T15:30:00Z',
    matchDetails: [
      {
        matchPointId: 'mp-001',
        name: 'Document Type',
        expected: 'PASSPORT',
        actual: 'PASSPORT',
        matched: true,
        confidence: 0.98
      },
      {
        matchPointId: 'mp-002',
        name: 'MRZ Zone',
        matched: true,
        confidence: 0.95
      },
      {
        matchPointId: 'mp-003',
        name: 'Photo Area',
        matched: true,
        confidence: 0.92
      }
    ]
  },
  {
    id: 'validation-002',
    documentId: 'doc-002',
    templateId: 'template-002',
    templateName: 'UK Driver License',
    documentName: 'sarah_license.jpg',
    userId: 'user-002',
    userName: 'Sarah Johnson',
    status: 'invalid',
    score: 68,
    validatedAt: '2025-04-11T09:45:00Z',
    matchDetails: [
      {
        matchPointId: 'mp-004',
        name: 'DVLA Logo',
        matched: true,
        confidence: 0.89
      },
      {
        matchPointId: 'mp-005',
        name: 'License Number Format',
        matched: false,
        confidence: 0.35
      },
      {
        matchPointId: 'mp-006',
        name: 'Security Hologram',
        matched: false,
        confidence: 0.42
      }
    ]
  },
  {
    id: 'validation-003',
    documentId: 'doc-003',
    templateId: 'template-003',
    templateName: 'German ID Card',
    documentName: 'miguel_id.jpg',
    userId: 'user-003',
    userName: 'Miguel Rodriguez',
    status: 'needs_review',
    score: 82,
    validatedAt: '2025-04-12T16:15:00Z',
    matchDetails: [
      {
        matchPointId: 'mp-007',
        name: 'Federal Eagle',
        matched: true,
        confidence: 0.91
      },
      {
        matchPointId: 'mp-008',
        name: 'Document Title',
        expected: 'PERSONALAUSWEIS',
        actual: 'PERSONALAUS EIS',
        matched: false,
        confidence: 0.76
      },
      {
        matchPointId: 'mp-009',
        name: 'Chip Location',
        matched: true,
        confidence: 0.88
      }
    ]
  }
];

export function DocumentTemplateMatching() {
  const [templates, setTemplates] = useState<DocumentTemplate[]>(MOCK_TEMPLATES);
  const [validations, setValidations] = useState<ValidationResult[]>(MOCK_VALIDATIONS);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'valid' | 'invalid' | 'needs_review'>('all');
  const [activeTab, setActiveTab] = useState<'results' | 'templates'>('results');
  const [isTemplateEditor, setIsTemplateEditor] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<DocumentTemplate | null>(null);
  const [selectedValidation, setSelectedValidation] = useState<ValidationResult | null>(null);
  const [isValidationDetail, setIsValidationDetail] = useState(false);

  // Filter validations based on search term and status filter
  const filteredValidations = validations.filter(validation => {
    const matchesSearch = 
      validation.documentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      validation.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      validation.templateName.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || validation.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  // Filter templates based on search term
  const filteredTemplates = templates.filter(template =>
    template.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    template.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    template.country.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Format date for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' at ' + date.toLocaleTimeString();
  };

  // Handle template selection
  const handleSelectTemplate = (template: DocumentTemplate) => {
    setSelectedTemplate(template);
    setIsTemplateEditor(true);
  };

  // Handle validation detail view
  const handleViewValidation = (validation: ValidationResult) => {
    setSelectedValidation(validation);
    setIsValidationDetail(true);
  };

  // Get status badge
  const getStatusBadge = (status: 'valid' | 'invalid' | 'needs_review') => {
    if (status === 'valid') {
      return (
        <Badge variant="default" className="bg-green-600">
          <CheckCircle className="h-3 w-3 mr-1" />
          Valid
        </Badge>
      );
    } else if (status === 'invalid') {
      return (
        <Badge variant="destructive">
          <X className="h-3 w-3 mr-1" />
          Invalid
        </Badge>
      );
    } else {
      return (
        <Badge variant="outline">
          <AlertTriangle className="h-3 w-3 mr-1" />
          Needs Review
        </Badge>
      );
    }
  };

  // Score color based on value
  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-green-600';
    if (score >= 75) return 'text-amber-600';
    return 'text-red-600';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Document Template Matching</h2>
          <p className="text-muted-foreground">
            Validate documents against known templates
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as any)} className="space-y-4">
        <TabsList>
          <TabsTrigger value="results">Validation Results</TabsTrigger>
          <TabsTrigger value="templates">Document Templates</TabsTrigger>
        </TabsList>

        <TabsContent value="results" className="space-y-4">
          {isValidationDetail && selectedValidation ? (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Validation Detail</CardTitle>
                    <CardDescription>
                      Detailed results for document validation
                    </CardDescription>
                  </div>
                  <Button variant="outline" onClick={() => setIsValidationDetail(false)}>
                    Back to List
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-lg font-semibold">Document Information</h3>
                      <div className="grid grid-cols-3 gap-y-2 mt-2">
                        <div className="text-sm text-muted-foreground">Document Name:</div>
                        <div className="col-span-2 text-sm">{selectedValidation.documentName}</div>
                        
                        <div className="text-sm text-muted-foreground">User:</div>
                        <div className="col-span-2 text-sm">{selectedValidation.userName}</div>
                        
                        <div className="text-sm text-muted-foreground">Template:</div>
                        <div className="col-span-2 text-sm">{selectedValidation.templateName}</div>
                        
                        <div className="text-sm text-muted-foreground">Validated At:</div>
                        <div className="col-span-2 text-sm">{formatDate(selectedValidation.validatedAt)}</div>
                        
                        <div className="text-sm text-muted-foreground">Status:</div>
                        <div className="col-span-2 text-sm">{getStatusBadge(selectedValidation.status)}</div>
                        
                        <div className="text-sm text-muted-foreground">Overall Score:</div>
                        <div className={`col-span-2 text-sm font-semibold ${getScoreColor(selectedValidation.score)}`}>
                          {selectedValidation.score}%
                        </div>
                      </div>
                    </div>
                    
                    <div className="h-[200px] border rounded-md relative flex items-center justify-center bg-gray-50">
                      <div className="text-center text-muted-foreground">
                        <FileText className="h-8 w-8 mx-auto mb-2" />
                        <p>Document image preview would appear here</p>
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="text-lg font-semibold mb-4">Match Details</h3>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Feature</TableHead>
                          <TableHead>Matched</TableHead>
                          <TableHead>Confidence</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selectedValidation.matchDetails.map((detail) => (
                          <TableRow key={detail.matchPointId}>
                            <TableCell>
                              <div className="font-medium">{detail.name}</div>
                              {detail.expected && (
                                <div className="text-xs text-muted-foreground">
                                  Expected: {detail.expected}
                                  {detail.actual && ` • Actual: ${detail.actual}`}
                                </div>
                              )}
                            </TableCell>
                            <TableCell>
                              {detail.matched ? (
                                <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                                  <Check className="h-3 w-3 mr-1" />
                                  Match
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                                  <X className="h-3 w-3 mr-1" />
                                  No Match
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell>
                              <div className={getScoreColor(detail.confidence * 100)}>
                                {Math.round(detail.confidence * 100)}%
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
                
                <Separator />
                
                <div className="flex justify-between">
                  <div>
                    <h3 className="text-lg font-semibold mb-2">Actions</h3>
                    <div className="text-sm text-muted-foreground">
                      Update the validation status or add notes
                    </div>
                  </div>
                  <div className="space-x-2">
                    <Button variant="outline" className="bg-green-50 text-green-700 border-green-200 hover:bg-green-100">
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Mark as Valid
                    </Button>
                    <Button variant="outline" className="bg-red-50 text-red-700 border-red-200 hover:bg-red-100">
                      <X className="h-4 w-4 mr-2" />
                      Mark as Invalid
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle>Template Validation Results</CardTitle>
                  <div className="flex items-center space-x-2">
                    <div className="relative">
                      <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        type="search"
                        placeholder="Search validations..."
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
                    variant={statusFilter === 'valid' ? 'default' : 'outline'} 
                    size="sm"
                    onClick={() => setStatusFilter('valid')}
                    className={statusFilter === 'valid' ? '' : 'text-green-700'}
                  >
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Valid
                  </Button>
                  <Button 
                    variant={statusFilter === 'invalid' ? 'default' : 'outline'} 
                    size="sm"
                    onClick={() => setStatusFilter('invalid')}
                    className={statusFilter === 'invalid' ? '' : 'text-red-700'}
                  >
                    <X className="h-3 w-3 mr-1" />
                    Invalid
                  </Button>
                  <Button 
                    variant={statusFilter === 'needs_review' ? 'default' : 'outline'} 
                    size="sm"
                    onClick={() => setStatusFilter('needs_review')}
                    className={statusFilter === 'needs_review' ? '' : 'text-amber-700'}
                  >
                    <AlertTriangle className="h-3 w-3 mr-1" />
                    Needs Review
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Document</TableHead>
                      <TableHead>User</TableHead>
                      <TableHead>Template</TableHead>
                      <TableHead>Score</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Validated At</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredValidations.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-6">
                          <div className="flex flex-col items-center justify-center text-muted-foreground">
                            <FileText className="h-8 w-8 mb-2" />
                            <p>No validation results found</p>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredValidations.map((validation) => (
                        <TableRow key={validation.id}>
                          <TableCell className="font-medium">{validation.documentName}</TableCell>
                          <TableCell>{validation.userName}</TableCell>
                          <TableCell>{validation.templateName}</TableCell>
                          <TableCell>
                            <span className={getScoreColor(validation.score)}>
                              {validation.score}%
                            </span>
                          </TableCell>
                          <TableCell>
                            {getStatusBadge(validation.status)}
                          </TableCell>
                          <TableCell>
                            {formatDate(validation.validatedAt)}
                          </TableCell>
                          <TableCell>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => handleViewValidation(validation)}
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              View
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="templates" className="space-y-4">
          {isTemplateEditor && selectedTemplate ? (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Template Editor</CardTitle>
                    <CardDescription>
                      Edit document template and match points
                    </CardDescription>
                  </div>
                  <Button variant="outline" onClick={() => setIsTemplateEditor(false)}>
                    Back to Templates
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="template-name">Template Name</Label>
                        <Input 
                          id="template-name" 
                          defaultValue={selectedTemplate.name} 
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="template-version">Version</Label>
                        <Input 
                          id="template-version" 
                          defaultValue={selectedTemplate.version} 
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="template-country">Country</Label>
                        <Input 
                          id="template-country" 
                          defaultValue={selectedTemplate.country} 
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="template-type">Document Type</Label>
                        <Input 
                          id="template-type" 
                          defaultValue={selectedTemplate.documentType} 
                        />
                      </div>
                      <div className="space-y-2 col-span-2">
                        <Label htmlFor="template-description">Description</Label>
                        <Input 
                          id="template-description" 
                          defaultValue={selectedTemplate.description} 
                        />
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <Label>Template Sample Image</Label>
                      <div className="h-[200px] border rounded-md relative flex items-center justify-center bg-gray-50">
                        <div className="text-center text-muted-foreground">
                          <Upload className="h-8 w-8 mx-auto mb-2" />
                          <p>Upload or replace template sample image</p>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="text-lg font-semibold mb-4">Match Points</h3>
                    <div className="space-y-3">
                      {selectedTemplate.matchPoints.map((point, index) => (
                        <div key={point.id} className="border rounded-md p-3 space-y-2">
                          <div className="flex items-center justify-between">
                            <h4 className="font-medium">{point.name}</h4>
                            <Badge variant="outline">
                              {point.type.replace('_', ' ')}
                            </Badge>
                          </div>
                          <div className="grid grid-cols-4 gap-2 text-sm">
                            <div className="text-muted-foreground">Position:</div>
                            <div className="col-span-3">x:{point.x}, y:{point.y}, w:{point.width}, h:{point.height}</div>
                            
                            {point.expectedValue && (
                              <>
                                <div className="text-muted-foreground">Expected:</div>
                                <div className="col-span-3">{point.expectedValue}</div>
                              </>
                            )}
                            
                            <div className="text-muted-foreground">Required:</div>
                            <div className="col-span-3">{point.required ? 'Yes' : 'No'}</div>
                          </div>
                        </div>
                      ))}
                      
                      <Button variant="outline" className="w-full">
                        + Add Match Point
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="flex justify-between">
                <Button variant="outline">Cancel</Button>
                <Button>Save Template</Button>
              </CardFooter>
            </Card>
          ) : (
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle>Document Templates</CardTitle>
                  <div className="flex items-center space-x-2">
                    <div className="relative">
                      <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        type="search"
                        placeholder="Search templates..."
                        className="pl-8 w-[250px]"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                    </div>
                    <Button>
                      + New Template
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredTemplates.length === 0 ? (
                    <div className="col-span-3 text-center py-6">
                      <div className="flex flex-col items-center justify-center text-muted-foreground">
                        <FileText className="h-8 w-8 mb-2" />
                        <p>No document templates found</p>
                      </div>
                    </div>
                  ) : (
                    filteredTemplates.map((template) => (
                      <Card key={template.id} className="overflow-hidden">
                        <div 
                          className="h-[140px] bg-gray-100 flex items-center justify-center border-b"
                        >
                          <FileText className="h-12 w-12 text-muted-foreground" />
                        </div>
                        <CardHeader className="p-4">
                          <CardTitle className="text-lg">{template.name}</CardTitle>
                          <CardDescription className="line-clamp-1">
                            {template.description}
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="p-4 pt-0 text-sm">
                          <div className="grid grid-cols-2 gap-y-1">
                            <div className="text-muted-foreground">Country:</div>
                            <div>{template.country}</div>
                            
                            <div className="text-muted-foreground">Type:</div>
                            <div className="capitalize">{template.documentType.replace('_', ' ')}</div>
                            
                            <div className="text-muted-foreground">Version:</div>
                            <div>{template.version}</div>
                            
                            <div className="text-muted-foreground">Match Points:</div>
                            <div>{template.matchPoints.length}</div>
                          </div>
                        </CardContent>
                        <CardFooter className="p-4 pt-0 flex justify-end">
                          <Button variant="outline" onClick={() => handleSelectTemplate(template)}>
                            Edit Template
                          </Button>
                        </CardFooter>
                      </Card>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
} 