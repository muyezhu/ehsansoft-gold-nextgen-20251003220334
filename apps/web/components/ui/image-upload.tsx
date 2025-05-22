"use client";

import { useState, useRef, useCallback } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Image } from "@/components/ui/image";
import { Upload, X, Image as ImageIcon, Loader2 } from "lucide-react";

export interface ImageUploadProps extends React.HTMLAttributes<HTMLDivElement> {
  onImageUpload: (file: File) => void;
  onImageRemove?: () => void;
  currentImageUrl?: string;
  className?: string;
  maxSizeMB?: number;
  acceptedFormats?: string[];
  aspectRatio?: "square" | "video" | "wide" | "auto";
  showPreview?: boolean;
  previewSize?: "small" | "medium" | "large";
  isUploading?: boolean;
  label?: string;
  helpText?: string;
}

/**
 * Enhanced image upload component with:
 * - Drag and drop support
 * - Image preview with zoom
 * - File validation (size, format)
 * - Error handling
 */
export function ImageUpload({
  onImageUpload,
  onImageRemove,
  currentImageUrl,
  className,
  maxSizeMB = 5,
  acceptedFormats = ["image/jpeg", "image/png", "image/webp"],
  aspectRatio = "auto",
  showPreview = true,
  previewSize = "medium",
  isUploading = false,
  label = "Upload Image",
  helpText = "Drag & drop or click to select",
  ...props
}: ImageUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentImageUrl || null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Size in MB to bytes
  const maxSizeBytes = maxSizeMB * 1024 * 1024;

  // Aspect ratio classes
  const aspectRatioClasses = {
    square: "aspect-square",
    video: "aspect-video",
    wide: "aspect-[2/1]",
    auto: "",
  };

  // Preview size classes
  const previewSizeClasses = {
    small: "h-32",
    medium: "h-48",
    large: "h-64",
  };

  // Handle file validation
  const validateFile = (file: File): string | null => {
    // Check file type
    if (!acceptedFormats.includes(file.type)) {
      return `Invalid file format. Accepted formats: ${acceptedFormats
        .map((format) => format.split("/")[1].toUpperCase())
        .join(", ")}`;
    }

    // Check file size
    if (file.size > maxSizeBytes) {
      return `File is too large. Maximum size is ${maxSizeMB}MB`;
    }

    return null;
  };

  // Handle file selection
  const handleFileChange = useCallback(
    (file: File) => {
      const validationError = validateFile(file);
      setError(validationError);

      if (!validationError) {
        const objectUrl = URL.createObjectURL(file);
        setPreviewUrl(objectUrl);
        onImageUpload(file);
      }
    },
    [onImageUpload, maxSizeBytes, acceptedFormats]
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileChange(e.target.files[0]);
    }
  };

  // Handle file drop
  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);

      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleFileChange(e.dataTransfer.files[0]);
      }
    },
    [handleFileChange]
  );

  // Handle drag events
  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  // Handle file removal
  const handleRemove = () => {
    setPreviewUrl(null);
    setError(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
    if (onImageRemove) {
      onImageRemove();
    }
  };

  return (
    <div
      className={cn("space-y-4", className)}
      {...props}
    >
      {/* Image preview */}
      {showPreview && previewUrl && (
        <div className="relative rounded-md overflow-hidden border">
          <div className={cn(
            aspectRatioClasses[aspectRatio],
            previewSizeClasses[previewSize],
            "w-full"
          )}>
            <Image
              src={previewUrl}
              alt="Image preview"
              fill
              className="object-cover"
              showSkeleton={true}
            />
          </div>
          <Button
            variant="destructive"
            size="icon"
            className="absolute top-2 right-2"
            onClick={handleRemove}
            disabled={isUploading}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}

      {/* Upload area */}
      {(!previewUrl || !showPreview) && (
        <div
          className={cn(
            "border border-dashed rounded-md flex flex-col items-center justify-center p-8 bg-muted/20",
            isDragging && "border-primary bg-primary/5",
            aspectRatioClasses[aspectRatio],
            aspectRatio !== "auto" && "w-full"
          )}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
        >
          <ImageIcon className="h-8 w-8 text-muted-foreground mb-2" />
          <p className="text-sm font-medium">{label}</p>
          <p className="text-xs text-muted-foreground mt-1">
            {helpText}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Accepted formats: {acceptedFormats.map(f => f.split('/')[1].toUpperCase()).join(', ')} (Max {maxSizeMB}MB)
          </p>
        </div>
      )}

      {/* Error message */}
      {error && (
        <p className="text-sm text-destructive">{error}</p>
      )}

      {/* Upload button */}
      <div className="flex items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          accept={acceptedFormats.join(',')}
          onChange={handleInputChange}
          disabled={isUploading}
          className="hidden"
          id="image-upload"
        />
        <label htmlFor="image-upload" className="w-full">
          <Button 
            variant="outline" 
            className="w-full" 
            disabled={isUploading}
            asChild
          >
            <span>
              {isUploading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Uploading...
                </>
              ) : previewUrl ? (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  Change Image
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  Select Image
                </>
              )}
            </span>
          </Button>
        </label>
        
        {previewUrl && onImageRemove && (
          <Button
            variant="outline"
            size="icon"
            onClick={handleRemove}
            disabled={isUploading}
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
} 