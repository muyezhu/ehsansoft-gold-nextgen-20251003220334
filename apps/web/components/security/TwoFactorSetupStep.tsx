'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Copy, Check, AlertTriangle } from 'lucide-react';
import { toast } from '@/components/ui/use-toast';

interface TwoFactorSetupStepProps {
  onProceed: () => void;
  onCancel: () => void;
}

export function TwoFactorSetupStep({ onProceed, onCancel }: TwoFactorSetupStepProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');
  const [secretKey, setSecretKey] = useState<string>('');
  const [hasCopied, setHasCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function generateSetupData() {
      try {
        setIsLoading(true);
        setError(null);

        const response = await fetch('/api/auth/2fa/setup', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || 'Failed to generate 2FA setup data');
        }

        setQrCodeUrl(data.qrCodeUrl);
        setSecretKey(data.secretKey);
      } catch (err) {
        console.error('Error generating 2FA setup:', err);
        setError(err instanceof Error ? err.message : 'Failed to generate 2FA setup');
        toast({
          title: 'Setup Failed',
          description: err instanceof Error ? err.message : 'Failed to generate 2FA setup',
          variant: 'destructive',
        });
      } finally {
        setIsLoading(false);
      }
    }

    generateSetupData();
  }, []);

  const copySecretKey = () => {
    navigator.clipboard.writeText(secretKey).then(() => {
      setHasCopied(true);
      toast({
        title: 'Copied',
        description: 'Secret key copied to clipboard',
      });
      setTimeout(() => setHasCopied(false), 2000);
    });
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Set Up Two-Factor Authentication</CardTitle>
        <CardDescription>
          Enhance your account security by enabling two-factor authentication.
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
            <div className="space-y-4">
              <div className="text-sm space-y-2">
                <p>1. Install an authenticator app like Google Authenticator, Authy, or Microsoft Authenticator.</p>
                <p>2. Scan the QR code below with your authenticator app.</p>
              </div>
              
              <div className="flex justify-center border rounded-lg p-4 bg-muted/20">
                {qrCodeUrl && (
                  <Image 
                    src={qrCodeUrl} 
                    alt="QR Code for 2FA setup" 
                    width={200} 
                    height={200}
                    className="mx-auto"
                  />
                )}
              </div>
            </div>
            
            <div className="space-y-2">
              <p className="text-sm font-medium">Or enter this code manually:</p>
              <div className="flex items-center space-x-2">
                <code className="rounded bg-muted px-[0.3rem] py-[0.2rem] font-mono text-sm font-semibold">
                  {secretKey}
                </code>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={copySecretKey}
                  className="h-8 w-8 p-0"
                >
                  {hasCopied ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                  <span className="sr-only">Copy secret key</span>
                </Button>
              </div>
            </div>
          </>
        )}
      </CardContent>
      
      <CardFooter className="flex justify-between space-x-2">
        <Button 
          variant="outline" 
          onClick={onCancel}
          disabled={isLoading}
          className="flex-1"
        >
          Cancel
        </Button>
        <Button
          onClick={onProceed}
          disabled={isLoading || !qrCodeUrl || !secretKey}
          className="flex-1"
        >
          Continue
        </Button>
      </CardFooter>
    </Card>
  );
} 