'use client';

import { useState } from 'react';
import { DocumentViewer } from './DocumentViewer';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeftRight } from 'lucide-react';

interface DocumentComparisonProps {
  documentA: {
    url: string;
    name: string;
    type: string;
  };
  documentB: {
    url: string;
    name: string;
    type: string;
  };
  onClose?: () => void;
}

export function DocumentComparison({
  documentA,
  documentB,
  onClose
}: DocumentComparisonProps) {
  const [comparisonMode, setComparisonMode] = useState<'side-by-side' | 'overlay'>('side-by-side');
  const [activeDocument, setActiveDocument] = useState<'a' | 'b'>('a');

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Document Comparison</CardTitle>
            <CardDescription>
              Compare documents to identify differences
            </CardDescription>
          </div>
          <div className="flex space-x-2">
            <Tabs value={comparisonMode} onValueChange={(value) => setComparisonMode(value as 'side-by-side' | 'overlay')}>
              <TabsList>
                <TabsTrigger value="side-by-side">Side by Side</TabsTrigger>
                <TabsTrigger value="overlay">Overlay</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {comparisonMode === 'side-by-side' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="mb-2 font-medium text-center">Document A: {documentA.name}</div>
              <DocumentViewer 
                documentUrl={documentA.url}
                documentName={documentA.name}
                documentType={documentA.type}
                readOnly={true}
              />
            </div>
            <div>
              <div className="mb-2 font-medium text-center">Document B: {documentB.name}</div>
              <DocumentViewer 
                documentUrl={documentB.url}
                documentName={documentB.name}
                documentType={documentB.type}
                readOnly={true}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex justify-center space-x-2">
              <Button 
                variant={activeDocument === 'a' ? "default" : "outline"}
                onClick={() => setActiveDocument('a')}
              >
                Document A
              </Button>
              <Button 
                variant="outline"
                onClick={() => setActiveDocument(activeDocument === 'a' ? 'b' : 'a')}
              >
                <ArrowLeftRight className="h-4 w-4" />
                Switch
              </Button>
              <Button 
                variant={activeDocument === 'b' ? "default" : "outline"}
                onClick={() => setActiveDocument('b')}
              >
                Document B
              </Button>
            </div>
            
            <div className="relative">
              <div className={`transition-opacity duration-300 ${activeDocument === 'a' ? 'opacity-100' : 'opacity-0'}`}
                   style={{ position: activeDocument === 'a' ? 'relative' : 'absolute', top: 0, left: 0, right: 0 }}>
                <DocumentViewer 
                  documentUrl={documentA.url}
                  documentName={documentA.name}
                  documentType={documentA.type}
                  readOnly={true}
                />
              </div>
              
              <div className={`transition-opacity duration-300 ${activeDocument === 'b' ? 'opacity-100' : 'opacity-0'}`}
                   style={{ position: activeDocument === 'b' ? 'relative' : 'absolute', top: 0, left: 0, right: 0 }}>
                <DocumentViewer 
                  documentUrl={documentB.url}
                  documentName={documentB.name}
                  documentType={documentB.type}
                  readOnly={true}
                />
              </div>
            </div>
          </div>
        )}
        
        {onClose && (
          <div className="mt-4 flex justify-end">
            <Button variant="outline" onClick={onClose}>
              Close Comparison
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
} 