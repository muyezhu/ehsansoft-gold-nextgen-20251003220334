'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Info, Loader2, ArrowRight } from 'lucide-react';
import { toast } from '@/components/ui/use-toast';

interface SMSBackupProps {
  onComplete: () => void;
  onCancel: () => void;
}

export function SMSBackup({ onComplete, onCancel }: SMSBackupProps) {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [isVerificationSent, setIsVerificationSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSendVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!phoneNumber) {
      setError('Please enter a valid phone number');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      
      const response = await fetch('/api/auth/2fa/sms/setup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ phoneNumber }),
      });
      
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Failed to send verification code');
      }
      
      toast({
        title: 'Verification code sent',
        description: 'Please check your phone for the verification code',
      });
      
      setIsVerificationSent(true);
    } catch (err) {
      console.error('Error sending verification:', err);
      setError(err instanceof Error ? err.message : 'Failed to send verification code');
      toast({
        title: 'Failed to send code',
        description: err instanceof Error ? err.message : 'Failed to send verification code',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (verificationCode.length !== 6) {
      setError('Verification code must be 6 digits');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      
      const response = await fetch('/api/auth/2fa/sms/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          phoneNumber,
          code: verificationCode 
        }),
      });
      
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Invalid verification code');
      }
      
      toast({
        title: 'Phone number verified',
        description: 'Your phone number has been added as a backup method',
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
        <CardTitle>Add SMS Backup</CardTitle>
        <CardDescription>
          Add a phone number to receive verification codes via SMS if you don't have access to your authenticator app
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              Your phone number will only be used for security purposes and will be encrypted in our database.
            </AlertDescription>
          </Alert>
          
          {!isVerificationSent ? (
            <form onSubmit={handleSendVerification}>
              <div className="space-y-2">
                <Label htmlFor="phoneNumber">Phone Number</Label>
                <Input
                  id="phoneNumber"
                  type="tel"
                  placeholder="+1 555 555 5555"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="text-base"
                  disabled={isSubmitting}
                  aria-describedby="phone-number-description"
                />
                <p id="phone-number-description" className="text-sm text-muted-foreground">
                  Enter your phone number including country code (e.g., +1 for US)
                </p>
                {error && (
                  <p className="text-sm text-destructive mt-1">{error}</p>
                )}
              </div>
            </form>
          ) : (
            <form onSubmit={handleVerify}>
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
                <p className="text-sm text-muted-foreground">
                  We sent a verification code to {phoneNumber}
                </p>
                <Button 
                  variant="link" 
                  className="p-0 h-auto text-sm" 
                  type="button"
                  onClick={() => setIsVerificationSent(false)}
                >
                  Change phone number
                </Button>
                {error && (
                  <p className="text-sm text-destructive mt-1">{error}</p>
                )}
              </div>
            </form>
          )}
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
        
        {!isVerificationSent ? (
          <Button
            onClick={handleSendVerification}
            disabled={!phoneNumber || isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                Send Code
                <ArrowRight className="ml-2 h-4 w-4" />
              </>
            )}
          </Button>
        ) : (
          <Button
            onClick={handleVerify}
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
        )}
      </CardFooter>
    </Card>
  );
} 