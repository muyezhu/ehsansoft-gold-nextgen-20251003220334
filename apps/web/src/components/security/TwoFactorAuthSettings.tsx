'use client';

import { useState, useEffect } from 'react';
import { TwoFactorSetupStep } from './TwoFactorSetupStep';
import { TwoFactorVerificationStep } from './TwoFactorVerificationStep';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/components/ui/use-toast';
import { Shield, ShieldAlert, Loader2 } from 'lucide-react';

export interface TwoFactorAuthSettingsProps {
  userId: string;
  is2FAEnabled: boolean;
}

type SetupStep = 'idle' | 'setup' | 'verify' | 'success';

export function TwoFactorAuthSettings({ userId, is2FAEnabled }: TwoFactorAuthSettingsProps) {
  const [setupStep, setSetupStep] = useState<SetupStep>('idle');
  const [isLoading, setIsLoading] = useState(false);
  const [secretKey, setSecretKey] = useState('');
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [isDisabling, setIsDisabling] = useState(false);

  const handleStartSetup = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/2fa/setup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId }),
      });

      if (!response.ok) {
        throw new Error('Failed to start 2FA setup');
      }

      const data = await response.json();
      setSecretKey(data.secret);
      setQrCodeUrl(data.qrCodeUrl);
      setSetupStep('setup');
    } catch (error) {
      console.error('Error starting 2FA setup:', error);
      toast({
        title: 'Setup Error',
        description: 'There was a problem starting the 2FA setup. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyCode = async (code: string) => {
    try {
      const response = await fetch('/api/auth/2fa/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId,
          code,
          secret: secretKey,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Verification failed');
      }

      setSetupStep('success');
      return true;
    } catch (error) {
      console.error('Error verifying 2FA code:', error);
      return false;
    }
  };

  const handleDisable2FA = async () => {
    setIsDisabling(true);
    try {
      const response = await fetch('/api/auth/2fa/disable', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId }),
      });

      if (!response.ok) {
        throw new Error('Failed to disable 2FA');
      }

      toast({
        title: 'Two-Factor Authentication Disabled',
        description: 'Two-Factor Authentication has been disabled for your account.',
      });
      
      // Reset the state
      setSetupStep('idle');
      setSecretKey('');
      setQrCodeUrl('');
      
      // Reload the page to reflect the changes
      window.location.reload();
    } catch (error) {
      console.error('Error disabling 2FA:', error);
      toast({
        title: 'Error',
        description: 'There was a problem disabling 2FA. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsDisabling(false);
    }
  };

  // Reset to initial state when component mounts
  useEffect(() => {
    if (is2FAEnabled) {
      setSetupStep('success');
    } else {
      setSetupStep('idle');
    }
  }, [is2FAEnabled]);

  if (setupStep === 'setup') {
    return (
      <TwoFactorSetupStep
        qrCodeUrl={qrCodeUrl}
        secretKey={secretKey}
        onContinue={() => setSetupStep('verify')}
        onCancel={() => setSetupStep('idle')}
      />
    );
  }

  if (setupStep === 'verify') {
    return (
      <TwoFactorVerificationStep
        onVerify={handleVerifyCode}
        onCancel={() => setSetupStep('idle')}
      />
    );
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            {is2FAEnabled ? (
              <Shield className="h-5 w-5 text-green-500" />
            ) : (
              <ShieldAlert className="h-5 w-5 text-yellow-500" />
            )}
            <CardTitle>Two-Factor Authentication</CardTitle>
          </div>
          {is2FAEnabled && (
            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
              Enabled
            </Badge>
          )}
        </div>
        <CardDescription>
          Add an extra layer of security to your account by requiring a verification code when you sign in.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col space-y-4">
          {is2FAEnabled ? (
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Two-Factor Authentication is enabled</p>
                <p className="text-sm text-muted-foreground">
                  Your account is protected with an authenticator app.
                </p>
              </div>
              <Button 
                variant="destructive" 
                onClick={handleDisable2FA}
                disabled={isDisabling}
              >
                {isDisabling && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Disable 2FA
              </Button>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Two-Factor Authentication is not enabled</p>
                <p className="text-sm text-muted-foreground">
                  Protect your account with an authenticator app.
                </p>
              </div>
              <Button 
                onClick={handleStartSetup}
                disabled={isLoading}
              >
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Set up 2FA
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
} 