'use client';

import { useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  AlertCircle, 
  CheckCircle, 
  FileText, 
  Upload,
  X
} from 'lucide-react';
import { Image } from '@/components/ui/image';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { DocumentClassificationService, ClassificationResult, DocumentType } from '@/lib/services/kyc/documentClassificationService';

interface DocumentClassificationProps {
  onClassified?: (result: ClassificationResult) => void;
  onApprove?: (result: ClassificationResult) => void;
  onReject?: () => void;
}

export function DocumentClassification({
  onClassified,
  onApprove,
  onReject
}: DocumentClassificationProps) {
  const [file, setFile] = useState<File | null>(null);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [classificationResult, setClassificationResult] = useState<ClassificationResult | null>(null);
  
  // Mock classification service (in a real app, this would be fetched from API)
  const classificationService = new DocumentClassificationService();
  
  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0] || null;
    setFile(selectedFile);
    setClassificationResult(null);
    
    if (selectedFile) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setPreviewUrl(event.target?.result as string);
      };
      reader.readAsDataURL(selectedFile);
    } else {
      setPreviewUrl(null);
    }
  }, []);
  
  const handleClassify = useCallback(async () => {
    if (!file) return;
    
    setProcessing(true);
    setProgress(0);
    
    // Simulate processing steps
    const updateProgress = () => {
      setProgress(prev => {
        const newProgress = prev + Math.random() * 15;
        return newProgress > 95 ? 95 : newProgress;
      });
    };
    
    const progressInterval = setInterval(updateProgress, 500);
    
    try {
      // In a real implementation, this would be an API call to a backend service
      // Here we're using the service directly for demonstration
      const result = await classificationService.classifyDocument(
        previewUrl || '',
        file.type,
        file.size
      );
      
      setClassificationResult(result);
      if (onClassified) {
        onClassified(result);
      }
    } catch (error) {
      console.error('Error classifying document:', error);
    } finally {
      clearInterval(progressInterval);
      setProgress(100);
      setTimeout(() => setProcessing(false), 500);
    }
  }, [file, previewUrl, classificationService, onClassified]);
  
  const handleApprove = useCallback(() => {
    if (classificationResult && onApprove) {
      onApprove(classificationResult);
    }
  }, [classificationResult, onApprove]);
  
  const handleClear = useCallback(() => {
    setFile(null);
    setPreviewUrl(null);
    setClassificationResult(null);
    setProgress(0);
  }, []);
  
  // Get color based on confidence score
  const getConfidenceColor = (confidence: number): string => {
    if (confidence >= 0.8) return 'text-green-600';
    if (confidence >= 0.6) return 'text-yellow-600';
    return 'text-red-600';
  };
  
  // Get text label for document type
  const getDocumentTypeLabel = (type: DocumentType): string => {
    switch (type) {
      case DocumentType.PASSPORT:
        return 'Passport';
      case DocumentType.ID_CARD:
        return 'ID Card';
      case DocumentType.DRIVERS_LICENSE:
        return 'Driver\'s License';
      case DocumentType.RESIDENCE_PERMIT:
        return 'Residence Permit';
      case DocumentType.PROOF_OF_ADDRESS:
        return 'Proof of Address';
      case DocumentType.BANK_STATEMENT:
        return 'Bank Statement';
      case DocumentType.UTILITY_BILL:
        return 'Utility Bill';
      case DocumentType.SELFIE:
        return 'Selfie';
      default:
        return 'Other/Unknown';
    }
  };
  
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Document Classification</CardTitle>
        <CardDescription>
          Upload a document for automatic classification and data extraction
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Document Upload */}
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <Input 
              id="document-upload" 
              type="file" 
              accept="image/jpeg,image/png,application/pdf" 
              onChange={handleFileChange}
              disabled={processing}
            />
            <Button 
              variant="secondary" 
              onClick={handleClear}
              disabled={!file || processing}
            >
              <X className="h-4 w-4 mr-1" />
              Clear
            </Button>
          </div>
          
          {!file && !processing && (
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
              <FileText className="h-8 w-8 mx-auto text-gray-400" />
              <p className="mt-2 text-sm text-gray-500">
                Upload an identity document or proof of address to automatically classify it
              </p>
            </div>
          )}
          
          {/* Processing Indicator */}
          {processing && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Processing document...</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} />
            </div>
          )}
          
          {/* Document Preview */}
          {previewUrl && !processing && (
            <div className="mt-4">
              <h3 className="text-sm font-medium mb-2">Document Preview</h3>
              <div className="border rounded-md overflow-hidden max-h-60">
                <Image
                  src={previewUrl}
                  alt="Document Preview"
                  width={800}
                  height={600}
                  className="max-w-full h-auto max-h-60 mx-auto"
                />
              </div>
            </div>
          )}
          
          {file && !processing && !classificationResult && (
            <Button onClick={handleClassify}>
              <Upload className="h-4 w-4 mr-1" />
              Classify Document
            </Button>
          )}
        </div>
        
        {/* Classification Results */}
        {classificationResult && (
          <div className="space-y-4 mt-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium">Classification Results</h3>
              <Badge 
                variant={classificationResult.confidence > 0.6 ? "default" : "destructive"}
              >
                {getDocumentTypeLabel(classificationResult.documentType)}
              </Badge>
            </div>
            
            <div className="flex items-center">
              <span className="text-sm mr-2">Confidence:</span>
              <span className={`font-medium ${getConfidenceColor(classificationResult.confidence)}`}>
                {Math.round(classificationResult.confidence * 100)}%
              </span>
            </div>
            
            {/* Detected Fields */}
            <div>
              <h4 className="text-sm font-medium mb-2">Detected Fields</h4>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Field</TableHead>
                    <TableHead>Value</TableHead>
                    <TableHead>Confidence</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {classificationResult.detectedFields.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center py-4">
                        No fields detected
                      </TableCell>
                    </TableRow>
                  ) : (
                    classificationResult.detectedFields.map((field, index) => (
                      <TableRow key={index}>
                        <TableCell className="capitalize">
                          {field.type.replace(/_/g, ' ')}
                        </TableCell>
                        <TableCell className="font-medium">{field.value}</TableCell>
                        <TableCell>
                          <span className={getConfidenceColor(field.confidence)}>
                            {Math.round(field.confidence * 100)}%
                          </span>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
            
            {/* Validation Errors */}
            {classificationResult.validationErrors.length > 0 && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Validation Issues</AlertTitle>
                <AlertDescription>
                  <ul className="list-disc pl-5 mt-2 space-y-1">
                    {classificationResult.validationErrors.map((error, index) => (
                      <li key={index}>{error}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}
            
            {/* Success Message */}
            {classificationResult.validationErrors.length === 0 && classificationResult.confidence > 0.7 && (
              <Alert className="bg-green-50 text-green-800 border-green-200">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <AlertTitle>Document Valid</AlertTitle>
                <AlertDescription>
                  The document has been successfully validated with high confidence.
                </AlertDescription>
              </Alert>
            )}
          </div>
        )}
      </CardContent>
      
      {classificationResult && (onApprove || onReject) && (
        <CardFooter className="flex justify-end space-x-2 border-t pt-6">
          {onReject && (
            <Button variant="outline" onClick={onReject}>
              Reject
            </Button>
          )}
          {onApprove && (
            <Button 
              onClick={handleApprove}
              disabled={classificationResult.confidence < 0.6 || classificationResult.validationErrors.length > 0}
            >
              Approve
            </Button>
          )}
        </CardFooter>
      )}
    </Card>
  );
} 