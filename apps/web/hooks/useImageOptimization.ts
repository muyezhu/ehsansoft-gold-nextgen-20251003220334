'use client';

import { useState, useEffect } from 'react';

interface ImageOptimizationOptions {
  quality?: number;
  format?: 'auto' | 'webp' | 'avif' | 'jpeg' | 'png';
  width?: number;
  height?: number;
  blur?: number;
}

/**
 * Custom hook for optimizing images
 * Provides utilities for determining optimal image format, sizes, and sources
 */
export function useImageOptimization(
  src: string,
  options: ImageOptimizationOptions = {}
) {
  const [optimizedSrc, setOptimizedSrc] = useState<string>(src);
  const [supportsWebp, setSupportsWebp] = useState<boolean | null>(null);
  const [supportsAvif, setSupportsAvif] = useState<boolean | null>(null);
  
  // Check browser support for modern image formats
  useEffect(() => {
    const checkImageSupport = async () => {
      // Check WebP support
      const webpSupport = await testImageFormat('webp');
      setSupportsWebp(webpSupport);
      
      // Check AVIF support
      const avifSupport = await testImageFormat('avif');
      setSupportsAvif(avifSupport);
    };
    
    checkImageSupport();
  }, []);
  
  // Update optimized source when support is determined or options change
  useEffect(() => {
    if (supportsWebp === null || supportsAvif === null) return;
    
    // Get the optimal image format based on browser support and options
    const format = getOptimalFormat(options.format);
    
    // Apply optimizations to the source URL if not already a data URL
    if (!src.startsWith('data:')) {
      setOptimizedSrc(optimizeImageUrl(src, {
        ...options,
        format
      }));
    }
  }, [src, options, supportsWebp, supportsAvif]);
  
  // Test if browser supports a specific image format
  const testImageFormat = (format: string): Promise<boolean> => {
    if (typeof window === 'undefined') return Promise.resolve(false);
    
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(true);
      img.onerror = () => resolve(false);
      
      // Create a small test image in the format
      img.src = `data:image/${format};base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=`;
    });
  };
  
  // Get the optimal format based on browser support and preference
  const getOptimalFormat = (preferred?: 'auto' | 'webp' | 'avif' | 'jpeg' | 'png'): string => {
    if (preferred && preferred !== 'auto') return preferred;
    
    // Auto-detect best format
    if (supportsAvif) return 'avif';
    if (supportsWebp) return 'webp';
    
    // Extract original format from src if possible
    const extension = src.split('.').pop()?.toLowerCase();
    if (extension && ['jpg', 'jpeg', 'png', 'gif', 'webp', 'avif'].includes(extension)) {
      return extension === 'jpg' ? 'jpeg' : extension;
    }
    
    // Default to JPEG
    return 'jpeg';
  };
  
  /**
   * Generate a responsive sizes attribute for the image
   * @param breakpoints Custom breakpoints for the sizes attribute
   * @returns A sizes attribute string for the image
   */
  const getSizes = (breakpoints?: Record<string, string>): string => {
    const defaultBreakpoints = {
      '(max-width: 640px)': '100vw',
      '(max-width: 1024px)': '50vw',
      'default': '33vw'
    };
    
    const bp = breakpoints || defaultBreakpoints;
    
    return Object.entries(bp)
      .map(([query, size]) => query === 'default' ? size : `${query} ${size}`)
      .join(', ');
  };
  
  /**
   * Optimize an image URL with parameters like width, height, quality, format
   */
  const optimizeImageUrl = (
    url: string, 
    imageOptions: ImageOptimizationOptions & { format?: string }
  ): string => {
    // Handle already optimized URLs or data URLs
    if (url.includes('_next/image') || url.startsWith('data:')) {
      return url;
    }
    
    // Handle external URLs that can't be optimized by Next.js
    if (url.startsWith('http') && !isLocalDomain(url)) {
      return url;
    }
    
    // For internal/relative URLs, prepare for Next.js Image optimization
    // (Next.js Image component will handle the actual transformation)
    return url;
  };
  
  /**
   * Check if a URL is for a local domain that Next.js can optimize
   */
  const isLocalDomain = (url: string): boolean => {
    try {
      const { hostname } = new URL(url);
      const allowedDomains = [
        'localhost',
        'melligold.ir', 
        'assets.melligold.ir',
        'melligold-storage.s3.eu-central-1.amazonaws.com'
      ];
      
      return allowedDomains.some(domain => hostname === domain || hostname.endsWith(`.${domain}`));
    } catch (e) {
      return false;
    }
  };
  
  // Return the optimized image src and helper functions
  return {
    optimizedSrc,
    supportsWebp,
    supportsAvif,
    getSizes,
    optimizeImageUrl
  };
} 