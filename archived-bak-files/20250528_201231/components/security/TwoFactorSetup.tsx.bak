'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AlertTriangle, Shield, Loader2, CheckCircle } from 'lucide-react';
import { toast } from '@/components/ui/use-toast';
import { TwoFactorVerificationForm } from './TwoFactorVerificationForm';
import { RecoveryCodesComponent } from './RecoveryCodesComponent';

type Step = 'intro' | 'verification' | 'recovery';

interface TwoFactorSetupProps {
  onComplete: () => void;
  onCancel: () => void;
}

export function TwoFactorSetup({ onComplete, onCancel }: TwoFactorSetupProps) {
  const [currentStep, setCurrentStep] = useState<Step>('intro');
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [is2FAEnabled, setIs2FAEnabled] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isDisabling, setIsDisabling] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Check if 2FA is already enabled
  useEffect(() => {
    const check2FAStatus = async () => {
      try {
        setIsLoading(true);
        setErrorMsg(null);
        
        const response = await fetch('/api/auth/2fa/status');
        
        if (!response.ok) {
          throw new Error('Failed to fetch 2FA status');
        }
        
        const data = await response.json();
        setIs2FAEnabled(data.twoFactorEnabled);
      } catch (error) {
        console.error('Error checking 2FA status:', error);
        setErrorMsg('Failed to load 2FA status. Please try again.');
        toast({
          title: 'Error',
          description: 'Failed to load 2FA status',
          variant: 'destructive',
        });
      } finally {
        setIsLoading(false);
      }
    };
    
    check2FAStatus();
  }, []);

  const handleStartSetup = async () => {
    try {
      setIsLoading(true);
      setErrorMsg(null);
      
      const response = await fetch('/api/auth/2fa/setup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to start 2FA setup');
      }
      
      const data = await response.json();
      setQrCodeUrl(data.qrCodeUrl);
      setCurrentStep('verification');
    } catch (error) {
      console.error('Setup error:', error);
      setErrorMsg(error instanceof Error ? error.message : 'Failed to start 2FA setup');
      toast({
        title: 'Setup failed',
        description: error instanceof Error ? error.message : 'Failed to start 2FA setup',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerificationComplete = (codes: string[]) => {
    setRecoveryCodes(codes);
    setCurrentStep('recovery');
  };

  const handleSetupComplete = () => {
    setIs2FAEnabled(true);
    setCurrentStep('intro');
    toast({
      title: 'Setup complete',
      description: 'Two-factor authentication has been enabled successfully',
    });
    onComplete();
  };

  const handleDisable2FA = async () => {
    // In a real app, you might want to ask for confirmation
    const confirmDisable = window.confirm(
      'Are you sure you want to disable two-factor authentication? This will make your account less secure.'
    );
    
    if (!confirmDisable) return;
    
    try {
      setIsDisabling(true);
      
      // This is a simplified version. In production, you'd want to
      // ask for the current 2FA code or password before disabling
      const verificationCode = prompt('Please enter your current 2FA code to confirm:');
      
      if (!verificationCode) {
        setIsDisabling(false);
        return;
      }
      
      const response = await fetch('/api/auth/2fa/disable', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ code: verificationCode }),
      });
      
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to disable 2FA');
      }
      
      setIs2FAEnabled(false);
      toast({
        title: 'Success',
        description: 'Two-factor authentication has been disabled',
      });
    } catch (error) {
      console.error('Error disabling 2FA:', error);
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to disable 2FA',
        variant: 'destructive',
      });
    } finally {
      setIsDisabling(false);
    }
  };

  const handleBack = () => {
    if (currentStep === 'verification') {
      setCurrentStep('intro');
    } else if (currentStep === 'recovery') {
      setCurrentStep('verification');
    }
  };

  // Show loading state
  if (isLoading && currentStep === 'intro') {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Two-Factor Authentication</CardTitle>
          <CardDescription>Loading authentication settings...</CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center py-10">
          <Loader2 className="h-8 w-8 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  // Show error state
  if (errorMsg && currentStep === 'intro') {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Two-Factor Authentication</CardTitle>
          <CardDescription>Something went wrong</CardDescription>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{errorMsg}</AlertDescription>
          </Alert>
          <Button 
            onClick={() => window.location.reload()} 
            className="mt-4 w-full"
          >
            Try Again
          </Button>
        </CardContent>
      </Card>
    );
  }

  // Show verification step
  if (currentStep === 'verification') {
    return (
      <TwoFactorVerificationForm
        qrCodeUrl={qrCodeUrl}
        onComplete={(codes) => handleVerificationComplete(codes)}
        onBack={handleBack}
      />
    );
  }

  // Show recovery codes step
  if (currentStep === 'recovery') {
    return (
      <RecoveryCodesComponent
        recoveryCodes={recoveryCodes}
        onFinish={handleSetupComplete}
      />
    );
  }

  // Default: show intro step with current status
  return (
    <Card>
      <CardHeader>
        <CardTitle>Two-Factor Authentication</CardTitle>
        <CardDescription>
          Add an extra layer of security to your account with time-based one-time passwords
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="status" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="status">Status</TabsTrigger>
            <TabsTrigger value="about">About 2FA</TabsTrigger>
          </TabsList>
          
          <TabsContent value="status" className="space-y-4">
            <div className="flex items-center justify-between rounded-lg border p-4">
              <div className="flex items-center space-x-4">
                <Shield className={is2FAEnabled ? "text-green-500" : "text-muted-foreground"} />
                <div>
                  <p className="text-sm font-medium leading-none">
                    Two-Factor Authentication is {is2FAEnabled ? 'enabled' : 'disabled'}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {is2FAEnabled
                      ? 'Your account has an extra layer of security'
                      : 'Enable 2FA for better account security'}
                  </p>
                </div>
              </div>
              
              {is2FAEnabled ? (
                <Button 
                  variant="destructive" 
                  onClick={handleDisable2FA}
                  disabled={isDisabling}
                >
                  {isDisabling ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Disabling...
                    </>
                  ) : (
                    'Disable'
                  )}
                </Button>
              ) : (
                <Button 
                  onClick={handleStartSetup}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Loading...
                    </>
                  ) : (
                    'Enable'
                  )}
                </Button>
              )}
            </div>
            
            {is2FAEnabled && (
              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertTitle>Protected</AlertTitle>
                <AlertDescription>
                  Your account is protected with two-factor authentication. You will need your authenticator app each time you sign in.
                </AlertDescription>
              </Alert>
            )}
            
            {!is2FAEnabled && (
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Recommended</AlertTitle>
                <AlertDescription>
                  Two-factor authentication is strongly recommended for all accounts to protect your assets and personal information.
                </AlertDescription>
              </Alert>
            )}
          </TabsContent>
          
          <TabsContent value="about" className="space-y-4">
            <Alert>
              <AlertTitle>What is Two-Factor Authentication?</AlertTitle>
              <AlertDescription>
                Two-factor authentication (2FA) adds an additional layer of security to your account by requiring both something you know (your password) and something you have (a code from your mobile device).
              </AlertDescription>
            </Alert>
            
            <div className="space-y-2">
              <h3 className="font-medium">How it works:</h3>
              <ul className="list-disc pl-5 space-y-1">
                <li>You'll set up an authenticator app on your mobile device</li>
                <li>When signing in, you'll be asked for a temporary code from your app</li>
                <li>This prevents unauthorized access even if your password is compromised</li>
                <li>Recovery codes are provided as backup if you lose access to your device</li>
              </ul>
            </div>
            
            <div className="space-y-2">
              <h3 className="font-medium">Recommended apps:</h3>
              <ul className="list-disc pl-5 space-y-1">
                <li>Google Authenticator (iOS, Android)</li>
                <li>Authy (iOS, Android, Desktop)</li>
                <li>Microsoft Authenticator (iOS, Android)</li>
                <li>1Password (iOS, Android, Desktop)</li>
              </ul>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
      
      <CardFooter className="flex justify-between">
        <Button 
          variant="outline" 
          onClick={onCancel}
        >
          Cancel
        </Button>
        <div className="text-xs text-muted-foreground">
          Last verified: {new Date().toLocaleDateString()}
        </div>
      </CardFooter>
    </Card>
  );
} 