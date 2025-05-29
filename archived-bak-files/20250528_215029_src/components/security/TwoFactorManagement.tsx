'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Shield, ShieldAlert, ShieldCheck, Loader2 } from 'lucide-react';
import { toast } from '@/components/ui/use-toast';
import { TwoFactorSetupStep } from './TwoFactorSetupStep';
import { TwoFactorVerificationStep } from './TwoFactorVerificationStep';

interface TwoFactorManagementProps {
  userId: string;
  initialEnabled?: boolean;
}

type SetupStep = 'idle' | 'setup' | 'verify' | 'recover';

export function TwoFactorManagement({ userId, initialEnabled = false }: TwoFactorManagementProps) {
  const [is2FAEnabled, setIs2FAEnabled] = useState(initialEnabled);
  const [currentStep, setCurrentStep] = useState<SetupStep>('idle');
  const [isLoading, setIsLoading] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [secretKey, setSecretKey] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);

  // Check current 2FA status when component mounts
  useEffect(() => {
    const checkTwoFactorStatus = async () => {
      try {
        setIsLoading(true);
        const response = await fetch('/api/auth/2fa/status');
        const data = await response.json();
        
        if (data.success) {
          setIs2FAEnabled(data.enabled);
        }
      } catch (error) {
        console.error('Failed to check 2FA status:', error);
        toast({
          title: 'Error',
          description: 'Failed to check two-factor authentication status.',
          variant: 'destructive',
        });
      } finally {
        setIsLoading(false);
      }
    };

    checkTwoFactorStatus();
  }, []);

  const handleStartSetup = async () => {
    try {
      setIsLoading(true);
      const response = await fetch('/api/auth/2fa/setup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId }),
      });

      const data = await response.json();

      if (data.success) {
        setQrCodeUrl(data.qrCodeUrl);
        setSecretKey(data.secretKey);
        setCurrentStep('setup');
      } else {
        throw new Error(data.message || 'Failed to initialize 2FA setup');
      }
    } catch (error) {
      console.error('Failed to start 2FA setup:', error);
      toast({
        title: 'Error',
        description: 'Failed to start two-factor authentication setup.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDisable2FA = async () => {
    if (!confirm('Are you sure you want to disable two-factor authentication? This will make your account less secure.')) {
      return;
    }

    try {
      setIsLoading(true);
      const response = await fetch('/api/auth/2fa/disable', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId }),
      });

      const data = await response.json();

      if (data.success) {
        setIs2FAEnabled(false);
        setCurrentStep('idle');
        toast({
          title: 'Success',
          description: 'Two-factor authentication has been disabled.',
        });
      } else {
        throw new Error(data.message || 'Failed to disable 2FA');
      }
    } catch (error) {
      console.error('Failed to disable 2FA:', error);
      toast({
        title: 'Error',
        description: 'Failed to disable two-factor authentication.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerificationSuccess = async (recoveryCodes: string[]) => {
    setIs2FAEnabled(true);
    setRecoveryCodes(recoveryCodes);
    setCurrentStep('recover');
    toast({
      title: 'Success',
      description: 'Two-factor authentication has been enabled.',
    });
  };

  const handleSetupCancel = () => {
    setCurrentStep('idle');
  };

  const handleFinishSetup = () => {
    setCurrentStep('idle');
  };

  // Show different steps based on current state
  const renderContent = () => {
    switch (currentStep) {
      case 'setup':
        return (
          <TwoFactorSetupStep
            qrCodeUrl={qrCodeUrl}
            secretKey={secretKey}
            onContinue={() => setCurrentStep('verify')}
            onCancel={handleSetupCancel}
          />
        );
      case 'verify':
        return (
          <TwoFactorVerificationStep
            onSuccess={handleVerificationSuccess}
          />
        );
      case 'recover':
        return (
          <Card className="w-full">
            <CardHeader>
              <CardTitle>Save Your Recovery Codes</CardTitle>
              <CardDescription>
                Keep these recovery codes in a safe place. You can use them to access your account if you lose your authenticator device.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-muted p-4 rounded-lg">
                <div className="grid grid-cols-2 gap-2">
                  {recoveryCodes.map((code, index) => (
                    <code key={index} className="block font-mono text-sm">
                      {code}
                    </code>
                  ))}
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                Each code can only be used once. Store these somewhere safe but accessible.
              </p>
            </CardContent>
            <CardFooter>
              <Button className="w-full" onClick={handleFinishSetup}>
                I've saved my recovery codes
              </Button>
            </CardFooter>
          </Card>
        );
      default:
        return (
          <Card className="w-full">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <CardTitle>Two-Factor Authentication</CardTitle>
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : is2FAEnabled ? (
                    <ShieldCheck className="h-5 w-5 text-green-500" />
                  ) : (
                    <ShieldAlert className="h-5 w-5 text-amber-500" />
                  )}
                </div>
                <Switch
                  checked={is2FAEnabled}
                  disabled={isLoading}
                  onCheckedChange={(checked) => {
                    if (!checked) {
                      handleDisable2FA();
                    } else {
                      handleStartSetup();
                    }
                  }}
                />
              </div>
              <CardDescription>
                Protect your account with an additional layer of security. When 2FA is enabled, you'll need to provide a verification code from your authenticator app when signing in.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start space-x-4">
                <Shield className="h-6 w-6 text-primary flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-medium">Enhanced Security</h4>
                  <p className="text-sm text-muted-foreground">
                    Even if someone knows your password, they won't be able to access your account without your authenticator device.
                  </p>
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex flex-col space-y-2">
              {!is2FAEnabled && (
                <Button 
                  className="w-full" 
                  onClick={handleStartSetup}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Setting up...
                    </>
                  ) : (
                    <>Enable Two-Factor Authentication</>
                  )}
                </Button>
              )}
              {is2FAEnabled && (
                <Button 
                  variant="secondary" 
                  className="w-full" 
                  onClick={() => setCurrentStep('recover')}
                >
                  View Recovery Codes
                </Button>
              )}
            </CardFooter>
          </Card>
        );
    }
  };

  return <div className="w-full max-w-lg mx-auto">{renderContent()}</div>;
} 