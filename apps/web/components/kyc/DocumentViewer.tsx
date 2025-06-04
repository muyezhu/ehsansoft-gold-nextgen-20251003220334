'use client';

import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  RotateCw,
  Check,
  X,
  Download,
  Maximize,
  Minimize,
} from 'lucide-react';
import { Image } from '@/components/ui/image';

interface DocumentViewerProps {
  documentUrl: string;
  documentName: string;
  documentType: string;
  onApprove?: () => void;
  onReject?: () => void;
  readOnly?: boolean;
}

export function DocumentViewer({
  documentUrl,
  documentName,
  documentType,
  onApprove,
  onReject,
  readOnly = false,
}: DocumentViewerProps) {
  // State for zoom and rotate
  const [zoom, setZoom] = useState(100);
  const [rotation, setRotation] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const viewerRef = useRef<HTMLDivElement>(null);
  
  // Zoom functions
  const handleZoomIn = () => {
    setZoom(prev => Math.min(prev + 10, 200));
  };

  const handleZoomOut = () => {
    setZoom(prev => Math.max(prev - 10, 50));
  };

  const handleZoomChange = (values: number[]) => {
    setZoom(values[0]);
  };

  // Rotation functions
  const handleRotateClockwise = () => {
    setRotation(prev => (prev + 90) % 360);
  };

  const handleRotateCounterClockwise = () => {
    setRotation(prev => (prev - 90 + 360) % 360);
  };

  // Download function
  const handleDownload = () => {
    // Create a temporary anchor element
    const a = document.createElement('a');
    a.href = documentUrl;
    a.download = documentName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Fullscreen function
  const toggleFullscreen = () => {
    const element = viewerRef.current;
    
    if (!element) return;
    
    if (!isFullscreen) {
      if (element.requestFullscreen) {
        element.requestFullscreen();
      }
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
      setIsFullscreen(false);
    }
  };

  return (
    <div className="flex flex-col" ref={viewerRef}>
      <Card className="mb-4">
        <CardContent className="p-4">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h3 className="font-semibold">{documentName}</h3>
              <p className="text-sm text-muted-foreground">{documentType}</p>
            </div>
            
            {!readOnly && (
              <div className="flex space-x-2">
                {onApprove && (
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button 
                          variant="default" 
                          className="bg-green-600 hover:bg-green-700"
                          onClick={onApprove}
                        >
                          <Check className="mr-1 h-4 w-4" />
                          Approve
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Approve this document</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                )}
                
                {onReject && (
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button 
                          variant="destructive" 
                          onClick={onReject}
                        >
                          <X className="mr-1 h-4 w-4" />
                          Reject
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Reject this document</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                )}
              </div>
            )}
          </div>
          
          {/* Image container */}
          <div className="relative border rounded-md overflow-hidden bg-gray-100 flex items-center justify-center">
            <div 
              style={{ 
                transform: `scale(${zoom / 100}) rotate(${rotation}deg)`,
                transformOrigin: 'center center',
                transition: 'transform 0.2s ease-in-out'
              }}
              className="overflow-auto max-h-[500px] flex items-center justify-center"
            >
              <Image
                src={documentUrl}
                alt={documentName}
                width={800}
                height={600}
                className="max-w-full"
                style={{
                  display: 'block',
                  objectFit: 'contain'
                }}
              />
            </div>
          </div>
          
          {/* Controls */}
          <div className="mt-4 flex flex-wrap gap-2 items-center">
            <div className="flex-1 min-w-[200px] flex items-center gap-3">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button 
                      variant="outline" 
                      size="icon" 
                      onClick={handleZoomOut}
                      disabled={zoom <= 50}
                    >
                      <ZoomOut className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Zoom out</TooltipContent>
                </Tooltip>
              </TooltipProvider>
              
              <Slider
                value={[zoom]}
                min={50}
                max={200}
                step={10}
                onValueChange={handleZoomChange}
                className="flex-1"
              />
              
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button 
                      variant="outline" 
                      size="icon" 
                      onClick={handleZoomIn}
                      disabled={zoom >= 200}
                    >
                      <ZoomIn className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Zoom in</TooltipContent>
                </Tooltip>
              </TooltipProvider>
              
              <span className="text-sm text-muted-foreground min-w-[40px]">{zoom}%</span>
            </div>
            
            <div className="flex gap-1">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button 
                      variant="outline" 
                      size="icon" 
                      onClick={handleRotateCounterClockwise}
                    >
                      <RotateCcw className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Rotate left</TooltipContent>
                </Tooltip>
              </TooltipProvider>
              
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button 
                      variant="outline" 
                      size="icon" 
                      onClick={handleRotateClockwise}
                    >
                      <RotateCw className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Rotate right</TooltipContent>
                </Tooltip>
              </TooltipProvider>
              
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button 
                      variant="outline" 
                      size="icon" 
                      onClick={toggleFullscreen}
                    >
                      {isFullscreen ? (
                        <Minimize className="h-4 w-4" />
                      ) : (
                        <Maximize className="h-4 w-4" />
                      )}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    {isFullscreen ? 'Exit fullscreen' : 'View fullscreen'}
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button 
                      variant="outline" 
                      size="icon" 
                      onClick={handleDownload}
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Download document</TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
} 