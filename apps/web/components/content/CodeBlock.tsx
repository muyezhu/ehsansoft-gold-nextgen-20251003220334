import React from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { coldarkDark } from 'react-syntax-highlighter/dist/cjs/styles/prism';
import { Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';

interface CodeBlockProps {
  children: string;
  className?: string;
  filename?: string;
}

export function CodeBlock({ children, className, filename }: CodeBlockProps) {
  const { toast } = useToast();
  const language = className ? className.replace('language-', '') : 'text';
  
  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(children || '');
      toast({
        title: 'Copied to clipboard',
        description: 'Code has been copied to clipboard',
        duration: 2000,
      });
    } catch (err) {
      toast({
        title: 'Failed to copy',
        description: 'Could not copy text to clipboard',
        variant: 'destructive',
        duration: 2000,
      });
    }
  };

  return (
    <div className="relative my-6 rounded-md overflow-hidden">
      {filename && (
        <div className="bg-zinc-800 text-zinc-200 text-xs px-4 py-2 border-b border-zinc-700">
          {filename}
        </div>
      )}
      <div className="relative">
        <Button
          variant="ghost"
          size="icon"
          className="absolute right-2 top-2 h-8 w-8 opacity-70 hover:opacity-100 z-10 text-zinc-300 hover:text-white hover:bg-zinc-700"
          onClick={copyToClipboard}
          title="Copy to clipboard"
        >
          <Copy size={16} />
          <span className="sr-only">Copy code</span>
        </Button>
        <SyntaxHighlighter
          language={language}
          style={coldarkDark}
          customStyle={{
            margin: 0,
            borderRadius: 0,
            fontSize: '0.9rem',
            backgroundColor: '#18181b', // zinc-900
          }}
          codeTagProps={{
            style: {
              fontSize: 'inherit',
              lineHeight: 1.5,
            },
          }}
          wrapLongLines={false}
        >
          {children.trim()}
        </SyntaxHighlighter>
      </div>
    </div>
  );
} 