'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Copy, Check, Save, ArrowRight, AlertTriangle } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

interface RecoveryCodesComponentProps {
  recoveryCodes: string[];
  onFinish: () => void;
}

export function RecoveryCodesComponent({ recoveryCodes, onFinish }: RecoveryCodesComponentProps) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);

  // Handle copying of recovery codes
  const handleCopyClick = async () => {
    try {
      await navigator.clipboard.writeText(recoveryCodes.join('\n'));
      setCopied(true);
      toast({
        title: 'Copied!',
        description: 'Recovery codes copied to clipboard',
      });
      
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      toast({
        title: 'Failed to copy',
        description: 'Please copy the codes manually',
        variant: 'destructive',
      });
    }
  };

  // Handle downloading recovery codes as a text file
  const handleDownloadClick = () => {
    try {
      const content = recoveryCodes.join('\n');
      const blob = new Blob([content], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      
      const a = document.createElement('a');
      a.href = url;
      a.download = 'melligold-recovery-codes.txt';
      document.body.appendChild(a);
      a.click();
      
      // Clean up
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      toast({
        title: 'Downloaded',
        description: 'Recovery codes saved to your device',
      });
      
      setAcknowledged(true);
    } catch (err) {
      toast({
        title: 'Download failed',
        description: 'Please copy the codes manually',
        variant: 'destructive',
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Save Your Recovery Codes</CardTitle>
        <CardDescription>
          If you lose access to your authenticator app, you can use these codes to sign in.
          Each code can only be used once.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <Alert className="bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-900/20 dark:border-amber-800 dark:text-amber-200">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription className="font-medium">
            Important: Save these recovery codes in a secure location. They will not be shown again!
          </AlertDescription>
        </Alert>

        <div className="p-4 bg-muted rounded-md font-mono text-sm">
          {recoveryCodes.map((code, index) => (
            <div key={index} className="my-1">
              {code}
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <Button 
            variant="outline" 
            className="flex-1"
            onClick={handleCopyClick}
          >
            {copied ? (
              <>
                <Check className="mr-2 h-4 w-4" />
                Copied
              </>
            ) : (
              <>
                <Copy className="mr-2 h-4 w-4" />
                Copy Codes
              </>
            )}
          </Button>
          <Button 
            variant="outline" 
            className="flex-1"
            onClick={handleDownloadClick}
          >
            <Save className="mr-2 h-4 w-4" />
            Download Codes
          </Button>
        </div>
      </CardContent>
      <CardFooter>
        <Button 
          onClick={onFinish}
          className="w-full"
          disabled={!acknowledged && !copied}
        >
          I've Saved My Recovery Codes
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </CardFooter>
    </Card>
  );
} 