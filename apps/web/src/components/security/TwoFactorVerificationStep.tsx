'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { FormMessage } from '@/components/ui/form';
import { Loader2 } from 'lucide-react';
import { toast } from '@/components/ui/use-toast';

interface TwoFactorVerificationStepProps {
  onSuccess: (recoveryCodes: string[]) => void;
  onCancel?: () => void;
}

export function TwoFactorVerificationStep({ onSuccess, onCancel }: TwoFactorVerificationStepProps) {
  const [verificationCode, setVerificationCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleVerifyCode = async () => {
    if (!verificationCode || verificationCode.length !== 6) {
      setError('Please enter a valid 6-digit verification code');
      return;
    }

    try {
      setIsLoading(true);
      setError('');

      const response = await fetch('/api/auth/2fa/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ code: verificationCode }),
      });

      const data = await response.json();

      if (data.success) {
        toast({
          title: 'Success',
          description: 'Two-factor authentication has been verified successfully.',
        });
        onSuccess(data.recoveryCodes || []);
      } else {
        throw new Error(data.message || 'Invalid verification code');
      }
    } catch (error) {
      console.error('Verification failed:', error);
      setError(error instanceof Error ? error.message : 'Failed to verify code');
      toast({
        title: 'Verification Failed',
        description: error instanceof Error ? error.message : 'Failed to verify code',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Only allow numbers and limit to 6 digits
    const value = e.target.value.replace(/[^0-9]/g, '').slice(0, 6);
    setVerificationCode(value);
    
    if (error && value.length === 6) {
      setError('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && verificationCode.length === 6) {
      handleVerifyCode();
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Verify Your Authenticator</CardTitle>
        <CardDescription>
          Enter the 6-digit verification code from your authenticator app to complete the setup.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            placeholder="Enter 6-digit code"
            value={verificationCode}
            onChange={handleCodeChange}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
            className="text-center text-lg tracking-widest"
            maxLength={6}
          />
          {error && <FormMessage>{error}</FormMessage>}
        </div>
        <p className="text-sm text-muted-foreground">
          Open your authenticator app and enter the code shown for MelliGold.
        </p>
      </CardContent>
      <CardFooter className="flex justify-between space-x-2">
        {onCancel && (
          <Button
            variant="outline"
            onClick={onCancel}
            disabled={isLoading}
            className="flex-1"
          >
            Back
          </Button>
        )}
        <Button
          onClick={handleVerifyCode}
          disabled={isLoading || verificationCode.length !== 6}
          className="flex-1"
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Verifying...
            </>
          ) : (
            <>Verify and Enable</>
          )}
        </Button>
      </CardFooter>
    </Card>
  );
} 