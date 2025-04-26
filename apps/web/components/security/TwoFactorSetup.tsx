import { useState } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { Alert, AlertDescription } from '@/components/ui/Alert';
import { CopyButton } from '@/components/ui/CopyButton';

enum SetupStep {
  INIT = 'init',
  SCAN = 'scan',
  VERIFY = 'verify',
  RECOVERY = 'recovery',
  COMPLETE = 'complete',
}

type TwoFactorSetupProps = {
  onComplete: () => void;
  onCancel: () => void;
};

export function TwoFactorSetup({ onComplete, onCancel }: TwoFactorSetupProps) {
  const [currentStep, setCurrentStep] = useState<SetupStep>(SetupStep.INIT);
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');
  const [secret, setSecret] = useState<string>('');
  const [verificationCode, setVerificationCode] = useState<string>('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  
  // Initiate 2FA setup
  const startSetup = async () => {
    setIsLoading(true);
    setErrorMessage('');
    
    try {
      const response = await fetch('/api/auth/2fa/setup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to start 2FA setup');
      }
      
      setQrCodeUrl(data.qrCode);
      setSecret(data.secret);
      setCurrentStep(SetupStep.SCAN);
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsLoading(false);
    }
  };
  
  // Verify the 2FA token
  const verifyToken = async () => {
    setIsLoading(true);
    setErrorMessage('');
    
    try {
      const response = await fetch('/api/auth/2fa/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token: verificationCode,
          method: 'APP',
        }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Invalid verification code');
      }
      
      setRecoveryCodes(data.recoveryCodes);
      setCurrentStep(SetupStep.RECOVERY);
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsLoading(false);
    }
  };
  
  // Copy recovery codes
  const copyRecoveryCodes = () => {
    navigator.clipboard.writeText(recoveryCodes.join('\n'));
  };
  
  // Complete setup
  const completeSetup = () => {
    setCurrentStep(SetupStep.COMPLETE);
    onComplete();
  };
  
  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>Two-Factor Authentication</CardTitle>
        <CardDescription>
          Enhance your account security with two-factor authentication
        </CardDescription>
      </CardHeader>
      
      <CardContent>
        {errorMessage && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        )}
        
        {currentStep === SetupStep.INIT && (
          <div className="space-y-4">
            <p>
              Two-factor authentication adds an extra layer of security to your account.
              Once enabled, you'll need to provide a verification code from your
              authentication app in addition to your password when signing in.
            </p>
            <Button onClick={startSetup} disabled={isLoading}>
              {isLoading ? 'Setting up...' : 'Set Up Two-Factor Authentication'}
            </Button>
          </div>
        )}
        
        {currentStep === SetupStep.SCAN && (
          <div className="space-y-6">
            <div className="text-center">
              <p className="mb-2">
                Scan this QR code with your authentication app (like Google Authenticator, 
                Microsoft Authenticator, or Authy).
              </p>
              <div className="flex justify-center my-4">
                {qrCodeUrl && (
                  <div className="border border-gray-200 p-2 rounded-md">
                    <Image
                      src={qrCodeUrl}
                      alt="QR Code for 2FA setup"
                      width={200}
                      height={200}
                    />
                  </div>
                )}
              </div>
            </div>
            
            <div className="space-y-2">
              <p className="text-sm text-gray-500">
                If you can't scan the QR code, you can manually enter this code:
              </p>
              <div className="flex">
                <Input
                  type="text"
                  readOnly
                  value={secret}
                  className="font-mono text-xs"
                />
                <CopyButton value={secret} className="ml-2" />
              </div>
            </div>
            
            <div className="space-y-2 pt-4">
              <p>Enter the 6-digit code from your authentication app:</p>
              <Input
                type="text"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value)}
                maxLength={6}
                pattern="[0-9]*"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="000000"
                className="text-center font-mono text-lg"
              />
              <div className="flex justify-between pt-2">
                <Button variant="outline" onClick={() => setCurrentStep(SetupStep.INIT)}>
                  Back
                </Button>
                <Button 
                  onClick={verifyToken} 
                  disabled={isLoading || verificationCode.length !== 6}
                >
                  {isLoading ? 'Verifying...' : 'Verify Code'}
                </Button>
              </div>
            </div>
          </div>
        )}
        
        {currentStep === SetupStep.RECOVERY && (
          <div className="space-y-4">
            <p>
              <strong>Save these recovery codes</strong> in a secure place. If you lose access
              to your authentication app, you can use these codes to sign in.
            </p>
            
            <div className="bg-gray-50 p-3 rounded-md overflow-auto max-h-48">
              <pre className="text-xs font-mono">
                {recoveryCodes.map((code, index) => (
                  <div key={index} className="py-1">
                    {code}
                  </div>
                ))}
              </pre>
            </div>
            
            <div className="flex justify-between">
              <Button variant="outline" onClick={copyRecoveryCodes}>
                Copy Codes
              </Button>
              <Button onClick={completeSetup}>
                I've Saved These Codes
              </Button>
            </div>
          </div>
        )}
      </CardContent>
      
      {currentStep === SetupStep.INIT && (
        <CardFooter>
          <Button variant="ghost" onClick={onCancel} className="w-full">
            Maybe Later
          </Button>
        </CardFooter>
      )}
    </Card>
  );
} 