import { useState } from 'react';
import { Button } from './Button';
import { Copy, Check } from 'lucide-react';

type CopyButtonProps = {
  value: string;
  className?: string;
};

export function CopyButton({ value, className }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      
      // Reset after 1.5 seconds
      setTimeout(() => {
        setCopied(false);
      }, 1500);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };
  
  return (
    <Button
      size="icon"
      variant="ghost"
      onClick={handleCopy}
      className={className}
      title={copied ? 'Copied!' : 'Copy to clipboard'}
    >
      {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
    </Button>
  );
} 