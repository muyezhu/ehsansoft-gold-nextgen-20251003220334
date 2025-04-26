import { useState } from 'react';
import { Button } from '../ui/Button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../ui/Card';
import { Input } from '../ui/Input';
import { Alert, AlertDescription } from '../ui/Alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/Tabs';

type DisableTwoFactorProps = {
  onComplete: () => void;
  onCancel: () => void;
};

export function DisableTwoFactor({ onComplete, onCancel }: DisableTwoFactorProps) {
  const [verificationCode, setVerificationCode] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [activeTab, setActiveTab] = useState<'code' | 'recovery'>('code');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  
  // Disable 2FA using a verification code
  const disableWithCode = async () => {
    setIsLoading(true);
    setErrorMessage('');
    
    try {
      const response = await fetch('/api/auth/2fa/disable', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token: verificationCode,
        }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to disable two-factor authentication');
      }
      
      onComplete();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'An unknown error occurred');
    } finally {
      setIsLoading(false);
    }
  };
  
  // Disable 2FA using a recovery code
  const disableWithRecovery = async () => {
    setIsLoading(true);
    setErrorMessage('');
    
    try {
      const response = await fetch('/api/auth/2fa/disable', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          recoveryCode,
        }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to disable two-factor authentication');
      }
      
      onComplete();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'An unknown error occurred');
    } finally {
      setIsLoading(false);
    }
  };
  
  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>Disable Two-Factor Authentication</CardTitle>
        <CardDescription>
          You're about to disable the additional security provided by two-factor authentication
        </CardDescription>
      </CardHeader>
      
      <CardContent>
        {errorMessage && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        )}
        
        <Tabs defaultValue="code" onValueChange={(value) => setActiveTab(value as 'code' | 'recovery')}>
          <TabsList className="grid grid-cols-2">
            <TabsTrigger value="code">Verification Code</TabsTrigger>
            <TabsTrigger value="recovery">Recovery Code</TabsTrigger>
          </TabsList>
          
          <TabsContent value="code" className="space-y-4 pt-4">
            <p>
              Enter the 6-digit code from your authentication app to disable two-factor authentication.
            </p>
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
            <div className="flex justify-end pt-2">
              <Button 
                onClick={disableWithCode} 
                disabled={isLoading || verificationCode.length !== 6}
              >
                {isLoading ? 'Verifying...' : 'Disable 2FA'}
              </Button>
            </div>
          </TabsContent>
          
          <TabsContent value="recovery" className="space-y-4 pt-4">
            <p>
              If you don't have access to your authentication app, you can use one of the recovery
              codes you saved when setting up two-factor authentication.
            </p>
            <Input
              type="text"
              value={recoveryCode}
              onChange={(e) => setRecoveryCode(e.target.value)}
              placeholder="Enter recovery code"
              className="font-mono"
            />
            <div className="flex justify-end pt-2">
              <Button 
                onClick={disableWithRecovery} 
                disabled={isLoading || !recoveryCode}
              >
                {isLoading ? 'Verifying...' : 'Disable 2FA'}
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
      
      <CardFooter className="flex justify-between">
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </CardFooter>
    </Card>
  );
} 