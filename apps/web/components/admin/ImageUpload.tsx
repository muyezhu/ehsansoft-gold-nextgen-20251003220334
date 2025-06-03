import { useState, ChangeEvent } from 'react';
import { Upload, X, Image as ImageIcon, Loader2 } from 'lucide-react'; // Renamed Image from lucide
import NextImage from 'next/image'; // Added NextImage import
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';

interface ImageUploadProps {
  currentImage?: string | null;
  onImageUploaded: (imageUrl: string) => void;
  maxSizeMB?: number;
  acceptedTypes?: string;
}

export default function ImageUpload({
  currentImage,
  onImageUploaded,
  maxSizeMB = 5,
  acceptedTypes = 'image/jpeg,image/png,image/webp'
}: ImageUploadProps) {
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentImage || null);
  const maxSizeBytes = maxSizeMB * 1024 * 1024;

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check file size
    if (file.size > maxSizeBytes) {
      toast({
        title: 'File too large',
        description: `Maximum file size is ${maxSizeMB}MB`,
        variant: 'destructive',
      });
      return;
    }

    // Check file type
    if (!acceptedTypes.includes(file.type)) {
      toast({
        title: 'Invalid file type',
        description: `Accepted file types: ${acceptedTypes.replace(/,/g, ', ')}`,
        variant: 'destructive',
      });
      return;
    }

    // Show preview
    const reader = new FileReader();
    reader.onload = () => {
      setPreviewUrl(reader.result as string);
    };
    reader.readAsDataURL(file);

    // Upload file
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to upload image');
      }

      const data = await response.json();
      onImageUploaded(data.url);
      
      toast({
        title: 'Upload successful',
        description: 'Image has been uploaded',
      });
    } catch (error) {
      console.error('Error uploading image:', error);
      toast({
        title: 'Upload failed',
        description: 'Failed to upload image. Please try again.',
        variant: 'destructive',
      });
      // Keep the preview so user doesn't lose their selection
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveImage = () => {
    setPreviewUrl(null);
  };

  return (
    <div className="space-y-4">
      {previewUrl ? (
        <div className="relative rounded-md overflow-hidden border h-48"> {/* Added h-48 here */}
          <NextImage
            src={previewUrl} 
            alt="Image preview" // Slightly more descriptive
            fill
            style={{ objectFit: 'cover' }}
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw" // Example sizes
          />
          <Button
            variant="destructive"
            size="icon"
            className="absolute top-2 right-2"
            onClick={handleRemoveImage}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      ) : (
        <div className="border border-dashed rounded-md flex flex-col items-center justify-center p-8 bg-muted/20 h-48"> {/* Added h-48 for consistent height */}
          <ImageIcon className="h-8 w-8 text-muted-foreground mb-2" /> {/* Use aliased ImageIcon */}
          <p className="text-sm text-muted-foreground">
            Drag & drop image or click to upload
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Accepted formats: JPEG, PNG, WebP (Max {maxSizeMB}MB)
          </p>
        </div>
      )}

      <div className="flex items-center gap-2">
        <Input
          type="file"
          accept={acceptedTypes}
          onChange={handleFileChange}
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
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  Select Image
                </>
              )}
            </span>
          </Button>
        </label>
      </div>
    </div>
  );
} 