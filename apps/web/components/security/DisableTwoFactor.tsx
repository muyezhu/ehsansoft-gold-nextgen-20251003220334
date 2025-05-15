'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { toast } from '@/components/ui/use-toast';

interface DisableTwoFactorProps {
  onComplete: () => void;
  onCancel: () => void;
}

export function DisableTwoFactor({ onComplete, onCancel }: DisableTwoFactorProps) {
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
      
      const response = await fetch('/api/auth/2fa/disable', {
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
      
      toast({
        title: 'Two-factor authentication disabled',
        description: 'Your account is no longer protected by two-factor authentication',
      });
      
      onComplete();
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
        <CardTitle>Disable Two-Factor Authentication</CardTitle>
        <CardDescription>
          You'll need to verify your identity to disable two-factor authentication
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Warning</AlertTitle>
            <AlertDescription>
              Disabling two-factor authentication will make your account less secure.
              Anyone who knows your password will be able to access your account.
            </AlertDescription>
          </Alert>
          
          <form onSubmit={handleSubmit}>
            <div className="space-y-2">
              <Label htmlFor="verificationCode">Current Verification Code</Label>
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
                aria-describedby="verification-code-description"
              />
              <p id="verification-code-description" className="text-sm text-muted-foreground">
                Enter the current verification code from your authenticator app to confirm your identity
              </p>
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
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancel
        </Button>
        <Button
          variant="destructive"
          onClick={handleSubmit}
          disabled={verificationCode.length !== 6 || isSubmitting}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Disabling...
            </>
          ) : (
            'Disable Two-Factor Authentication'
          )}
        </Button>
      </CardFooter>
    </Card>
  );
} 