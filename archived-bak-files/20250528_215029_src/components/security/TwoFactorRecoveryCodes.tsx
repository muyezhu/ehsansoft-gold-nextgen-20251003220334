'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Copy, Save, Loader2, AlertTriangle, CheckCircle } from 'lucide-react';
import { toast } from '@/components/ui/use-toast';

interface TwoFactorRecoveryCodesProps {
  onComplete: () => void;
  onBack: () => void;
}

export function TwoFactorRecoveryCodes({ onComplete, onBack }: TwoFactorRecoveryCodesProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [hasCopied, setHasCopied] = useState(false);
  const [hasDownloaded, setHasDownloaded] = useState(false);

  useEffect(() => {
    async function fetchRecoveryCodes() {
      try {
        setIsLoading(true);
        setError(null);

        const response = await fetch('/api/auth/2fa/recovery-codes', {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || 'Failed to retrieve recovery codes');
        }

        setRecoveryCodes(data.recoveryCodes);
      } catch (err) {
        console.error('Error fetching recovery codes:', err);
        setError(err instanceof Error ? err.message : 'Failed to retrieve recovery codes');
        toast({
          title: 'Error',
          description: err instanceof Error ? err.message : 'Failed to retrieve recovery codes',
          variant: 'destructive',
        });
      } finally {
        setIsLoading(false);
      }
    }

    fetchRecoveryCodes();
  }, []);

  const copyRecoveryCodes = () => {
    navigator.clipboard.writeText(recoveryCodes.join('\n')).then(() => {
      setHasCopied(true);
      toast({
        title: 'Copied',
        description: 'Recovery codes copied to clipboard',
      });
      setTimeout(() => setHasCopied(false), 2000);
    });
  };

  const downloadRecoveryCodes = () => {
    const blob = new Blob([recoveryCodes.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'melligold-recovery-codes.txt';
    document.body.appendChild(a);
    a.click();
    URL.revokeObjectURL(url);
    document.body.removeChild(a);
    
    setHasDownloaded(true);
    toast({
      title: 'Downloaded',
      description: 'Recovery codes saved to your device',
    });
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Your Recovery Codes</CardTitle>
        <CardDescription>
          Save these recovery codes in a secure location. Each code can only be used once.
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {isLoading ? (
          <div className="flex justify-center p-6">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : error ? (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : (
          <>
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                You'll need these recovery codes if you lose access to your authenticator app.
                Store them in a secure password manager or other safe location.
              </AlertDescription>
            </Alert>
            
            <div className="grid grid-cols-2 gap-2">
              {recoveryCodes.map((code, index) => (
                <code key={index} className="rounded bg-muted px-[0.3rem] py-[0.2rem] font-mono text-sm">
                  {code}
                </code>
              ))}
            </div>
            
            <div className="flex flex-wrap gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                className="flex items-center gap-1" 
                onClick={copyRecoveryCodes}
              >
                {hasCopied ? <CheckCircle className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {hasCopied ? 'Copied' : 'Copy Codes'}
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                className="flex items-center gap-1" 
                onClick={downloadRecoveryCodes}
              >
                {hasDownloaded ? <CheckCircle className="h-4 w-4" /> : <Save className="h-4 w-4" />}
                {hasDownloaded ? 'Downloaded' : 'Download Codes'}
              </Button>
            </div>
            
            {(hasCopied || hasDownloaded) && (
              <Alert>
                <CheckCircle className="h-4 w-4 text-green-500" />
                <AlertDescription className="text-green-700">
                  Great! Make sure to store your recovery codes safely.
                </AlertDescription>
              </Alert>
            )}
          </>
        )}
      </CardContent>
      
      <CardFooter className="flex justify-between space-x-2">
        <Button 
          variant="outline" 
          onClick={onBack}
          disabled={isLoading}
          className="flex-1"
        >
          Back
        </Button>
        <Button
          onClick={onComplete}
          disabled={isLoading || recoveryCodes.length === 0}
          className="flex-1"
        >
          Complete Setup
        </Button>
      </CardFooter>
    </Card>
  );
} 