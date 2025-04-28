"use client";

import { useState, useEffect } from 'react';
import Image, { PlaceholderValue } from 'next/image';
import { 
  detectDevice, 
  getOptimizedImageProps, 
  transformToOptimalFormat 
} from '../lib/optimizations';

interface OptimizedImageProps {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
  width?: number;
  height?: number;
}

export const OptimizedImage = ({ 
  src, 
  alt, 
  className = '', 
  priority = false,
  width: customWidth,
  height: customHeight
}: OptimizedImageProps) => {
  const [optimizedSrc, setOptimizedSrc] = useState(src);
  const [deviceType, setDeviceType] = useState<'mobile' | 'tablet' | 'desktop' | 'unknown'>('unknown');
  
  useEffect(() => {
    // Detect device on client side
    setDeviceType(detectDevice(navigator.userAgent));
    
    // Transform image to optimal format based on browser support
    const optimizeFormat = async () => {
      try {
        const optimizedUrl = await transformToOptimalFormat(src);
        setOptimizedSrc(optimizedUrl);
      } catch (error) {
        console.error('Failed to optimize image format:', error);
      }
    };
    
    optimizeFormat();
  }, [src]);
  
  // Get optimized props based on device
  const { 
    src: optimizedImageSrc, 
    alt: imageAlt, 
    placeholder,
    blurDataURL,
    quality
  } = getOptimizedImageProps(optimizedSrc, alt, priority, deviceType);
  
  return (
    <div className={`overflow-hidden ${className}`}>
      <Image
        src={optimizedImageSrc}
        alt={imageAlt}
        width={customWidth || 800} // Default fallback
        height={customHeight || 600} // Default fallback
        className="object-cover w-full h-full transition-opacity duration-300"
        onLoadingComplete={(image) => {
          // After loading, remove blur transition
          image.classList.remove('opacity-70');
        }}
        loading={priority ? "eager" : "lazy"}
        placeholder={placeholder as PlaceholderValue}
        blurDataURL={blurDataURL}
        quality={quality}
        style={{ opacity: 0.7 }} // Start with slightly transparent to show transition
      />
    </div>
  );
}; 