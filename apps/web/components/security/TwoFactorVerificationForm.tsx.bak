'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle, Loader2 } from 'lucide-react';
import { toast } from '@/components/ui/use-toast';
import Image from 'next/image';

interface TwoFactorVerificationFormProps {
  qrCodeUrl: string;
  onComplete: (recoveryCodes: string[]) => void;
  onBack: () => void;
}

export function TwoFactorVerificationForm({ qrCodeUrl, onComplete, onBack }: TwoFactorVerificationFormProps) {
  const [verificationCode, setVerificationCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (verificationCode.length !== 6) {
      setError('Verification code must be 6 digits');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      
      const response = await fetch('/api/auth/2fa/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ code: verificationCode }),
      });
      
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Invalid verification code');
      }
      
      const data = await response.json();
      
      toast({
        title: 'Verification successful',
        description: 'Two-factor authentication has been enabled',
      });
      
      onComplete(data.recoveryCodes || []);
    } catch (err) {
      console.error('Verification error:', err);
      setError(err instanceof Error ? err.message : 'Failed to verify code');
      toast({
        title: 'Verification failed',
        description: err instanceof Error ? err.message : 'Failed to verify code',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Verify Authenticator</CardTitle>
        <CardDescription>
          Scan the QR code and enter the verification code from your authenticator app
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          <div className="flex justify-center">
            {qrCodeUrl.startsWith('data:image') ? (
              <Image
                src={qrCodeUrl}
                alt="QR Code for authenticator app"
                width={200}
                height={200}
                className="border rounded-md"
              />
            ) : (
              <div className="border rounded-md p-4 bg-muted">
                <p className="text-sm text-center">QR code not available</p>
              </div>
            )}
          </div>
          
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Scan this code with your authenticator app (Google Authenticator, Authy, etc.) and enter the 6-digit code below.
            </AlertDescription>
          </Alert>
          
          <form onSubmit={handleSubmit}>
            <div className="space-y-2">
              <Label htmlFor="verificationCode">Verification Code</Label>
              <Input
                id="verificationCode"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                placeholder="Enter 6-digit code"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                className="text-center tracking-widest text-lg"
                disabled={isSubmitting}
              />
              {error && (
                <p className="text-sm text-destructive mt-1">{error}</p>
              )}
            </div>
          </form>
        </div>
      </CardContent>
      <CardFooter className="flex justify-between">
        <Button
          variant="outline"
          onClick={onBack}
          disabled={isSubmitting}
        >
          Back
        </Button>
        <Button
          onClick={handleSubmit}
          disabled={verificationCode.length !== 6 || isSubmitting}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Verifying...
            </>
          ) : (
            'Verify Code'
          )}
        </Button>
      </CardFooter>
    </Card>
  );
} 