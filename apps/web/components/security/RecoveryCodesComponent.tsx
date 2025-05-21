'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Copy, Download, AlertTriangle } from 'lucide-react';
import { toast } from '@/components/ui/use-toast';
import { saveAs } from 'file-saver';

interface RecoveryCodesComponentProps {
  recoveryCodes: string[];
  onFinish: () => void;
}

export function RecoveryCodesComponent({ recoveryCodes, onFinish }: RecoveryCodesComponentProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(recoveryCodes.join('\n'))
      .then(() => {
        setCopied(true);
        toast({
          title: 'Recovery codes copied',
          description: 'Recovery codes have been copied to your clipboard',
        });
        setTimeout(() => setCopied(false), 3000);
      })
      .catch((err) => {
        console.error('Failed to copy recovery codes:', err);
        toast({
          title: 'Failed to copy',
          description: 'Please try copying manually',
          variant: 'destructive',
        });
      });
  };

  const handleDownload = () => {
    const blob = new Blob([recoveryCodes.join('\n')], { type: 'text/plain;charset=utf-8' });
    saveAs(blob, 'melligold-2fa-recovery-codes.txt');
    
    toast({
      title: 'Recovery codes downloaded',
      description: 'Keep these codes in a safe place',
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recovery Codes</CardTitle>
        <CardDescription>
          Save these recovery codes in a secure location. Each code can only be used once.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          <Alert variant="warning">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              These codes will only be shown once. If you lose access to your authenticator app, you can use one of these codes to sign in.
            </AlertDescription>
          </Alert>
          
          <div className="bg-muted p-4 rounded-md">
            <div className="grid grid-cols-2 gap-2">
              {recoveryCodes.map((code, index) => (
                <div key={index} className="font-mono text-sm p-2 border border-border rounded bg-background">
                  {code}
                </div>
              ))}
            </div>
          </div>
          
          <div className="flex space-x-2">
            <Button
              variant="outline" 
              size="sm"
              onClick={handleCopy}
              className="flex-1"
            >
              <Copy className="mr-2 h-4 w-4" />
              {copied ? 'Copied!' : 'Copy Codes'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownload}
              className="flex-1"
            >
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
      </CardContent>
      <CardFooter>
        <Button onClick={onFinish} className="w-full">
          I've Saved My Recovery Codes
        </Button>
      </CardFooter>
    </Card>
  );
} 