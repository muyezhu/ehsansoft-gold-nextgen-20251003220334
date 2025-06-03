'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image'; // Added import
import * as QRCode from 'qrcode';

interface QRCodeGeneratorProps {
  value: string;
  size?: number;
  onGenerated?: (dataUrl: string) => void;
}

export function QRCodeGenerator({ 
  value, 
  size = 200, 
  onGenerated 
}: QRCodeGeneratorProps) {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!value) return;
    
    setIsLoading(true);
    QRCode.toDataURL(value, {
      width: size,
      margin: 1,
    })
      .then((url: string) => {
        setDataUrl(url);
        if (onGenerated) onGenerated(url);
        setIsLoading(false);
      })
      .catch((err: Error) => {
        console.error('Error generating QR code:', err);
        setError('Failed to generate QR code');
        setIsLoading(false);
      });
  }, [value, size, onGenerated]);

  if (isLoading) return (
    <div className="flex items-center justify-center w-full h-full">
      <div className="animate-pulse bg-gray-200 rounded-md w-[200px] h-[200px] flex items-center justify-center">
        <span className="text-sm text-gray-400">Loading QR Code...</span>
      </div>
    </div>
  );
  
  if (error) return <div className="text-red-500 text-center">{error}</div>;
  
  return (
    <Image
      src={dataUrl} 
      alt="QR Code" 
      width={size} 
      height={size} 
      className="mx-auto"
    />
  );
}