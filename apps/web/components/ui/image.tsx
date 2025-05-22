"use client";

import { useState, useEffect } from "react";
import NextImage, { ImageProps as NextImageProps } from "next/image";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

export interface ImageProps extends Omit<NextImageProps, 'alt'> {
  alt: string;
  className?: string;
  containerClassName?: string;
  showSkeleton?: boolean;
  fallbackSrc?: string;
  aspectRatio?: 'auto' | '1/1' | '16/9' | '4/3' | '3/2' | '2/3';
  objectFit?: 'cover' | 'contain' | 'fill' | 'none' | 'scale-down';
  rtl?: boolean; // For RTL-aware images that may need flipping
}

/**
 * Optimized image component that extends Next.js Image with:
 * - Fade-in transition effect when loaded
 * - Loading skeleton
 * - Error handling with fallback
 * - Responsive sizing with aspect ratio controls
 * - RTL support
 */
export function Image({
  src,
  alt,
  width,
  height,
  className,
  containerClassName,
  showSkeleton = true,
  fallbackSrc = "/images/placeholder.svg",
  aspectRatio = 'auto',
  objectFit = 'cover',
  sizes = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw",
  quality = 80,
  priority = false,
  rtl = false,
  ...props
}: ImageProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);
  const [imageSrc, setImageSrc] = useState(src);

  // Reset state when src changes
  useEffect(() => {
    setIsLoading(true);
    setError(false);
    setImageSrc(src);
  }, [src]);

  // Aspect ratio classes
  const aspectRatioClasses = {
    'auto': '',
    '1/1': 'aspect-square',
    '16/9': 'aspect-video',
    '4/3': 'aspect-[4/3]',
    '3/2': 'aspect-[3/2]',
    '2/3': 'aspect-[2/3]',
  };

  // Object fit classes
  const objectFitClasses = {
    'cover': 'object-cover',
    'contain': 'object-contain',
    'fill': 'object-fill',
    'none': 'object-none',
    'scale-down': 'object-scale-down',
  };

  const handleError = () => {
    if (imageSrc !== fallbackSrc) {
      setError(true);
      setImageSrc(fallbackSrc);
    }
  };

  return (
    <div 
      className={cn(
        "relative overflow-hidden",
        aspectRatioClasses[aspectRatio],
        containerClassName
      )}
    >
      {showSkeleton && isLoading && (
        <div className="absolute inset-0 z-10">
          <Skeleton className="h-full w-full" />
        </div>
      )}
      
      <NextImage
        src={imageSrc}
        alt={alt}
        width={width}
        height={height}
        quality={quality}
        priority={priority}
        sizes={sizes}
        onLoadingComplete={() => setIsLoading(false)}
        onError={handleError}
        className={cn(
          "transition-opacity duration-300",
          isLoading ? "opacity-0" : "opacity-100",
          objectFitClasses[objectFit],
          rtl && "rtl:scale-x-[-1]", // Flip horizontally for RTL when needed
          className
        )}
        {...props}
      />
    </div>
  );
} 