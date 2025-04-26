'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle, CheckCircle, Shield } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import QRCode from 'react-qr-code';
import { useSession } from 'next-auth/react';

interface TwoFactorStatus {
  enabled: boolean;
  method?: 'APP' | 'SMS';
  verified?: boolean;
  phoneNumber?: string;
}

export default function TwoFactorAuthPage() {
  const { toast } = useToast();
  const router = useRouter();
  const { data: session, status } = useSession();
  
  const [isLoading, setIsLoading] = useState(true);
  const [twoFactorStatus, setTwoFactorStatus] = useState<TwoFactorStatus>({ enabled: false });
  const [qrCodeUri, setQrCodeUri] = useState<string>('');
  const [secret, setSecret] = useState<string>('');
  const [phoneNumber, setPhoneNumber] = useState<string>('');
  const [verificationCode, setVerificationCode] = useState<string>('');
  const [setupMethod, setSetupMethod] = useState<'APP' | 'SMS'>('APP');
  const [showVerificationStep, setShowVerificationStep] = useState(false);
  
  // Fetch the current 2FA status
  useEffect(() => {
    if (status === 'loading') return;
    
    if (status !== 'authenticated') {
      router.push('/login');
      return;
    }
    
    fetchTwoFactorStatus();
  }, [status, router]);
  
  const fetchTwoFactorStatus = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/two-factor');
      const data = await response.json();
      
      setTwoFactorStatus(data);
      
      if (data.enabled && data.method) {
        setSetupMethod(data.method);
      }
      
      if (data.phoneNumber) {
        setPhoneNumber(data.phoneNumber);
      }
    } catch (error) {
      console.error('Error fetching 2FA status:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch two-factor authentication status',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  // Start the 2FA setup process
  const handleSetup = async () => {
    if (setupMethod === 'SMS' && !phoneNumber) {
      toast({
        title: 'Error',
        description: 'Please enter a phone number',
        variant: 'destructive'
      });
      return;
    }
    
    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/two-factor', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          method: setupMethod,
          phoneNumber: setupMethod === 'SMS' ? phoneNumber : undefined
        })
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to setup two-factor authentication');
      }
      
      if (setupMethod === 'APP') {
        setQrCodeUri(data.uri);
        setSecret(data.secret);
      }
      
      setShowVerificationStep(true);
      toast({
        title: 'Success',
        description: setupMethod === 'APP' 
          ? 'Please scan the QR code with your authenticator app'
          : 'A verification code has been sent to your phone',
        variant: 'default'
      });
    } catch (error) {
      console.error('Error setting up 2FA:', error);
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to setup two-factor authentication',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  // Verify the 2FA setup
  const handleVerify = async () => {
    if (!verificationCode) {
      toast({
        title: 'Error',
        description: 'Please enter the verification code',
        variant: 'destructive'
      });
      return;
    }
    
    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/two-factor/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          code: verificationCode
        })
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to verify two-factor authentication');
      }
      
      toast({
        title: 'Success',
        description: 'Two-factor authentication has been successfully set up',
        variant: 'default'
      });
      
      setShowVerificationStep(false);
      setVerificationCode('');
      fetchTwoFactorStatus();
    } catch (error) {
      console.error('Error verifying 2FA:', error);
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to verify two-factor authentication',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  // Request a new SMS code
  const handleResendSMSCode = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/two-factor/verify', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        }
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to send verification code');
      }
      
      toast({
        title: 'Success',
        description: 'A new verification code has been sent to your phone',
        variant: 'default'
      });
    } catch (error) {
      console.error('Error sending SMS code:', error);
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to send verification code',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  // Disable 2FA
  const handleDisable = async () => {
    if (!confirm('Are you sure you want to disable two-factor authentication? This will make your account less secure.')) {
      return;
    }
    
    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/two-factor', {
        method: 'DELETE'
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to disable two-factor authentication');
      }
      
      toast({
        title: 'Success',
        description: 'Two-factor authentication has been disabled',
        variant: 'default'
      });
      
      setTwoFactorStatus({ enabled: false });
      setShowVerificationStep(false);
      setQrCodeUri('');
      setSecret('');
      setVerificationCode('');
    } catch (error) {
      console.error('Error disabling 2FA:', error);
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to disable two-factor authentication',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  if (isLoading && status !== 'loading') {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full"></div>
      </div>
    );
  }
  
  return (
    <div className="container mx-auto py-8">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-3xl font-bold mb-4">Two-Factor Authentication</h1>
        
        {twoFactorStatus.enabled ? (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" />
                Two-Factor Authentication is Enabled
              </CardTitle>
              <CardDescription>
                Your account is currently protected with two-factor authentication via 
                {twoFactorStatus.method === 'APP' ? ' an authenticator app.' : ' SMS text messages.'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Alert className="mb-4">
                <CheckCircle className="h-4 w-4" />
                <AlertTitle>Your account is secure</AlertTitle>
                <AlertDescription>
                  Two-factor authentication adds an extra layer of security to your account by requiring both a password and a verification code.
                </AlertDescription>
              </Alert>
              
              {twoFactorStatus.method === 'SMS' && twoFactorStatus.phoneNumber && (
                <div className="mb-4">
                  <p className="text-sm">
                    Verification codes will be sent to: <strong>{twoFactorStatus.phoneNumber}</strong>
                  </p>
                </div>
              )}
            </CardContent>
            <CardFooter>
              <Button variant="destructive" onClick={handleDisable} disabled={isLoading}>
                Disable Two-Factor Authentication
              </Button>
            </CardFooter>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Set Up Two-Factor Authentication</CardTitle>
              <CardDescription>
                Two-factor authentication adds an extra layer of security to your account by requiring both a password and a verification code.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!showVerificationStep ? (
                <Tabs defaultValue={setupMethod} onValueChange={(value) => setSetupMethod(value as 'APP' | 'SMS')}>
                  <TabsList className="grid w-full grid-cols-2 mb-4">
                    <TabsTrigger value="APP">Authenticator App</TabsTrigger>
                    <TabsTrigger value="SMS">SMS</TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="APP">
                    <Alert className="mb-4">
                      <AlertCircle className="h-4 w-4" />
                      <AlertTitle>Authenticator App</AlertTitle>
                      <AlertDescription>
                        Use an authenticator app like Google Authenticator, Authy, or 1Password to generate verification codes.
                      </AlertDescription>
                    </Alert>
                    
                    <p className="text-sm mb-4">
                      Click the button below to start the setup process. You will be shown a QR code to scan with your authenticator app.
                    </p>
                  </TabsContent>
                  
                  <TabsContent value="SMS">
                    <Alert className="mb-4">
                      <AlertCircle className="h-4 w-4" />
                      <AlertTitle>SMS Verification</AlertTitle>
                      <AlertDescription>
                        Receive verification codes via SMS text messages on your phone.
                      </AlertDescription>
                    </Alert>
                    
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="phone">Phone Number</Label>
                        <Input
                          id="phone"
                          placeholder="+1234567890"
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                        />
                        <p className="text-sm text-muted-foreground">
                          Enter your phone number with country code (e.g., +1 for US)
                        </p>
                      </div>
                    </div>
                  </TabsContent>
                </Tabs>
              ) : (
                <div className="space-y-6">
                  {setupMethod === 'APP' && qrCodeUri && (
                    <div className="flex flex-col items-center space-y-4 mb-4">
                      <div className="p-4 bg-white rounded-md">
                        <QRCode value={qrCodeUri} size={200} />
                      </div>
                      <div className="text-center">
                        <p className="text-sm mb-2">
                          Scan this QR code with your authenticator app, or enter the code manually:
                        </p>
                        <code className="px-2 py-1 bg-muted rounded-md break-all text-xs">
                          {secret}
                        </code>
                      </div>
                    </div>
                  )}
                  
                  {setupMethod === 'SMS' && (
                    <div className="mb-4">
                      <p className="text-sm mb-2">
                        A verification code has been sent to your phone number ending in
                        <strong>{phoneNumber.slice(-4)}</strong>.
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleResendSMSCode}
                        disabled={isLoading}
                        className="mt-2"
                      >
                        Resend Code
                      </Button>
                    </div>
                  )}
                  
                  <div className="space-y-2">
                    <Label htmlFor="code">Verification Code</Label>
                    <Input
                      id="code"
                      placeholder="123456"
                      value={verificationCode}
                      onChange={(e) => setVerificationCode(e.target.value)}
                    />
                    <p className="text-sm text-muted-foreground">
                      Enter the 6-digit verification code from your
                      {setupMethod === 'APP' ? ' authenticator app' : ' SMS message'}
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
            <CardFooter className="flex justify-between">
              {!showVerificationStep ? (
                <>
                  <Button variant="outline" onClick={() => router.push('/settings/security')}>
                    Cancel
                  </Button>
                  <Button onClick={handleSetup} disabled={isLoading}>
                    Continue
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowVerificationStep(false);
                      setVerificationCode('');
                    }}
                    disabled={isLoading}
                  >
                    Back
                  </Button>
                  <Button onClick={handleVerify} disabled={isLoading}>
                    Verify
                  </Button>
                </>
              )}
            </CardFooter>
          </Card>
        )}
      </div>
    </div>
  );
} 