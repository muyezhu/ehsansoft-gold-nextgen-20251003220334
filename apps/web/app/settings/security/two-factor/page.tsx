'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle, CheckCircle, Shield, Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { useSession } from 'next-auth/react';
import Image from 'next/image';
import Link from 'next/link';
import { SecurityService, TwoFactorStatus } from '@/lib/services/security';

export default function TwoFactorAuthPage() {
  const { toast } = useToast();
  const router = useRouter();
  const { data: session, status } = useSession();
  
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [twoFactorStatus, setTwoFactorStatus] = useState<TwoFactorStatus>({ enabled: false });
  const [qrCodeUri, setQrCodeUri] = useState<string>('');
  const [secret, setSecret] = useState<string>('');
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [phoneNumber, setPhoneNumber] = useState<string>('');
  const [verificationCode, setVerificationCode] = useState<string>('');
  const [setupMethod, setSetupMethod] = useState<'APP' | 'SMS'>('APP');
  const [showVerificationStep, setShowVerificationStep] = useState(false);
  const [showBackupCodes, setShowBackupCodes] = useState(false);
  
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
      const status = await SecurityService.getTwoFactorStatus();
      
      setTwoFactorStatus(status);
      
      if (status.enabled && status.method) {
        setSetupMethod(status.method);
      }
      
      if (status.phoneNumber) {
        setPhoneNumber(status.phoneNumber);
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
    
    setIsSubmitting(true);
    try {
      const response = await SecurityService.setupTwoFactor(
        setupMethod,
        setupMethod === 'SMS' ? phoneNumber : undefined
      );
      
      if (setupMethod === 'APP' && response.qrCode) {
        setQrCodeUri(response.qrCode);
        setSecret(response.secret || '');
        
        if (response.backupCodes && response.backupCodes.length > 0) {
          setBackupCodes(response.backupCodes);
        }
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
      setIsSubmitting(false);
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
    
    setIsSubmitting(true);
    try {
      const success = await SecurityService.verifyTwoFactorSetup(verificationCode);
      
      if (!success) {
        throw new Error('Invalid verification code');
      }
      
      toast({
        title: 'Success',
        description: 'Two-factor authentication has been successfully set up',
        variant: 'default'
      });
      
      // If we have backup codes and this is app-based 2FA, show them
      if (backupCodes.length > 0 && setupMethod === 'APP') {
        setShowBackupCodes(true);
      } else {
        setShowVerificationStep(false);
        setVerificationCode('');
        fetchTwoFactorStatus();
      }
    } catch (error) {
      console.error('Error verifying 2FA:', error);
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to verify two-factor authentication',
        variant: 'destructive'
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  // Disable 2FA
  const handleDisable = async () => {
    if (!confirm('Are you sure you want to disable two-factor authentication? This will make your account less secure.')) {
      return;
    }
    
    setIsSubmitting(true);
    try {
      // For disabling, we need a verification code
      if (!verificationCode) {
        toast({
          title: 'Error',
          description: 'Please enter your verification code to disable 2FA',
          variant: 'destructive'
        });
        setIsSubmitting(false);
        return;
      }
      
      const success = await SecurityService.disableTwoFactor(verificationCode);
      
      if (!success) {
        throw new Error('Failed to disable two-factor authentication');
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
      setBackupCodes([]);
    } catch (error) {
      console.error('Error disabling 2FA:', error);
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to disable two-factor authentication',
        variant: 'destructive'
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  // After backup codes are saved
  const handleBackupCodesSaved = () => {
    setShowBackupCodes(false);
    setShowVerificationStep(false);
    setVerificationCode('');
    fetchTwoFactorStatus();
  };
  
  if (isLoading && status !== 'loading') {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }
  
  // Backup codes display
  if (showBackupCodes) {
    return (
      <div className="container mx-auto py-8">
        <div className="max-w-3xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" />
                Save Your Backup Codes
              </CardTitle>
              <CardDescription>
                Please save these backup codes in a secure location. You can use them to access your account if you lose your authenticator device.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="mb-4">
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Important</AlertTitle>
                  <AlertDescription>
                    Each code can only be used once. Keep these codes safe and secure.
                  </AlertDescription>
                </Alert>
              </div>
              
              <div className="grid grid-cols-2 gap-2 mb-6">
                {backupCodes.map((code, index) => (
                  <div 
                    key={index} 
                    className="p-2 border rounded font-mono text-center"
                  >
                    {code}
                  </div>
                ))}
              </div>
              
              <div className="flex flex-col space-y-2">
                <Button 
                  onClick={() => {
                    const codesText = backupCodes.join('\n');
                    navigator.clipboard.writeText(codesText);
                    toast({
                      title: 'Copied',
                      description: 'Backup codes copied to clipboard',
                    });
                  }}
                >
                  Copy to Clipboard
                </Button>
                
                <Button
                  variant="outline"
                  onClick={() => {
                    const blob = new Blob([backupCodes.join('\n')], { type: 'text/plain' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'melligold-backup-codes.txt';
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                  }}
                >
                  Download as Text File
                </Button>
              </div>
            </CardContent>
            <CardFooter>
              <Button 
                className="w-full"
                onClick={handleBackupCodesSaved}
              >
                I've Saved My Backup Codes
              </Button>
            </CardFooter>
          </Card>
        </div>
      </div>
    );
  }
  
  return (
    <div className="container mx-auto py-8">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold">Two-Factor Authentication</h1>
          <Button variant="outline" asChild>
            <Link href="/settings/security">Back to Security Settings</Link>
          </Button>
        </div>
        
        {twoFactorStatus.enabled ? (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-500" />
                Two-Factor Authentication is Enabled
              </CardTitle>
              <CardDescription>
                Your account is protected with two-factor authentication via 
                {twoFactorStatus.method === 'APP' ? ' an authenticator app' : ' SMS'}.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Security Note</AlertTitle>
                  <AlertDescription>
                    To disable two-factor authentication, you'll need to enter a valid verification code.
                  </AlertDescription>
                </Alert>
                
                <div className="space-y-2">
                  <Label htmlFor="verificationCode">Verification Code</Label>
                  <Input
                    id="verificationCode"
                    placeholder="Enter 6-digit code"
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value)}
                    maxLength={6}
                  />
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <Button
                variant="destructive"
                onClick={handleDisable}
                disabled={isSubmitting}
                className="w-full"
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
        ) : (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Set Up Two-Factor Authentication</CardTitle>
                <CardDescription>
                  Add an extra layer of security to your account by requiring a verification code in addition to your password.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {!showVerificationStep ? (
                  <div className="space-y-6">
                    <Tabs defaultValue="APP" onValueChange={(value) => setSetupMethod(value as 'APP' | 'SMS')}>
                      <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="APP">Authenticator App</TabsTrigger>
                        <TabsTrigger value="SMS">SMS</TabsTrigger>
                      </TabsList>
                      <TabsContent value="APP" className="space-y-4">
                        <div className="space-y-2">
                          <p className="text-sm text-muted-foreground">
                            Use an authenticator app like Google Authenticator, Authy, or Microsoft Authenticator to get two-factor authentication codes.
                          </p>
                        </div>
                      </TabsContent>
                      <TabsContent value="SMS" className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="phoneNumber">Phone Number</Label>
                          <Input
                            id="phoneNumber"
                            placeholder="+1 (555) 123-4567"
                            value={phoneNumber}
                            onChange={(e) => setPhoneNumber(e.target.value)}
                          />
                          <p className="text-xs text-muted-foreground">
                            Enter your phone number including country code, e.g. +1 for US.
                          </p>
                        </div>
                      </TabsContent>
                    </Tabs>
                    
                    <Button 
                      onClick={handleSetup}
                      disabled={isSubmitting || (setupMethod === 'SMS' && !phoneNumber)}
                      className="w-full"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Setting Up...
                        </>
                      ) : (
                        'Continue'
                      )}
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {setupMethod === 'APP' && qrCodeUri && (
                      <div className="flex flex-col items-center justify-center space-y-4">
                        <div className="border p-2 rounded-lg inline-block">
                          <Image 
                            src={qrCodeUri} 
                            alt="QR Code" 
                            width={200} 
                            height={200}
                          />
                        </div>
                        
                        {secret && (
                          <div className="space-y-1">
                            <p className="text-xs text-muted-foreground text-center">
                              If you can't scan the QR code, enter this code manually:
                            </p>
                            <div 
                              className="font-mono text-sm bg-muted p-2 rounded text-center"
                              onClick={() => {
                                navigator.clipboard.writeText(secret);
                                toast({
                                  title: 'Copied',
                                  description: 'Secret key copied to clipboard',
                                  duration: 2000,
                                });
                              }}
                            >
                              {secret}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                    
                    {setupMethod === 'SMS' && (
                      <Alert>
                        <AlertCircle className="h-4 w-4" />
                        <AlertTitle>SMS Code Sent</AlertTitle>
                        <AlertDescription>
                          We've sent a verification code to {phoneNumber}.
                        </AlertDescription>
                      </Alert>
                    )}
                    
                    <div className="space-y-2">
                      <Label htmlFor="verificationCode">Verification Code</Label>
                      <Input
                        id="verificationCode"
                        placeholder="Enter 6-digit code"
                        value={verificationCode}
                        onChange={(e) => setVerificationCode(e.target.value)}
                        maxLength={6}
                      />
                    </div>
                    
                    <div className="flex space-x-2">
                      <Button
                        variant="outline"
                        onClick={() => setShowVerificationStep(false)}
                        disabled={isSubmitting}
                        className="flex-1"
                      >
                        Back
                      </Button>
                      <Button
                        onClick={handleVerify}
                        disabled={isSubmitting || !verificationCode}
                        className="flex-1"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Verifying...
                          </>
                        ) : (
                          'Verify'
                        )}
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Why Use Two-Factor Authentication?</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <span className="font-medium">Enhanced Security:</span> Even if someone gets your password, they can't access your account without the second factor.
                  </li>
                  <li>
                    <span className="font-medium">Prevent Unauthorized Access:</span> Adds an extra layer of security to protect your funds and personal information.
                  </li>
                  <li>
                    <span className="font-medium">Peace of Mind:</span> Get real-time alerts when someone tries to access your account.
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
} 