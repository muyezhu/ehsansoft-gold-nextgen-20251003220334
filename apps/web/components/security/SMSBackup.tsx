import { useState } from 'react';
import { Button } from '../ui/Button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../ui/Card';
import { Input } from '../ui/Input';
import { Alert, AlertDescription } from '../ui/Alert';
import { PhoneIcon } from 'lucide-react';

enum SMSBackupStep {
  PHONE_INPUT = 'phone_input',
  VERIFICATION = 'verification',
  COMPLETE = 'complete',
}

type SMSBackupProps = {
  onComplete: () => void;
  onCancel: () => void;
};

export function SMSBackup({ onComplete, onCancel }: SMSBackupProps) {
  const [step, setStep] = useState<SMSBackupStep>(SMSBackupStep.PHONE_INPUT);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [backupId, setBackupId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  
  // Add phone number for backup
  const addPhoneNumber = async () => {
    setIsLoading(true);
    setErrorMessage('');
    
    try {
      const response = await fetch('/api/auth/2fa/sms-backup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phoneNumber,
        }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to add phone number');
      }
      
      setBackupId(data.backupId);
      setStep(SMSBackupStep.VERIFICATION);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'An unknown error occurred');
    } finally {
      setIsLoading(false);
    }
  };
  
  // Verify the SMS code
  const verifyCode = async () => {
    setIsLoading(true);
    setErrorMessage('');
    
    try {
      const response = await fetch('/api/auth/2fa/sms-backup', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          backupId,
          code: verificationCode,
        }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Invalid verification code');
      }
      
      setStep(SMSBackupStep.COMPLETE);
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
        <CardTitle>SMS Backup for Two-Factor</CardTitle>
        <CardDescription>
          Add a phone number as a backup method for two-factor authentication
        </CardDescription>
      </CardHeader>
      
      <CardContent>
        {errorMessage && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        )}
        
        {step === SMSBackupStep.PHONE_INPUT && (
          <div className="space-y-4">
            <p>
              Add a phone number to receive verification codes via SMS if you don't have
              access to your authentication app.
            </p>
            
            <div className="flex items-center">
              <PhoneIcon className="w-5 h-5 mr-2 text-gray-400" />
              <Input
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="Enter your phone number"
                className="flex-1"
              />
            </div>
            
            <p className="text-sm text-gray-500">
              Standard message and data rates may apply
            </p>
            
            <div className="flex justify-end pt-2">
              <Button 
                onClick={addPhoneNumber} 
                disabled={isLoading || !phoneNumber}
              >
                {isLoading ? 'Sending...' : 'Send Verification Code'}
              </Button>
            </div>
          </div>
        )}
        
        {step === SMSBackupStep.VERIFICATION && (
          <div className="space-y-4">
            <p>
              We've sent a verification code to <strong>{phoneNumber}</strong>.
              Enter the code below to verify your phone number.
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
            
            <div className="flex justify-between pt-2">
              <Button variant="outline" onClick={() => setStep(SMSBackupStep.PHONE_INPUT)}>
                Back
              </Button>
              <Button 
                onClick={verifyCode} 
                disabled={isLoading || verificationCode.length !== 6}
              >
                {isLoading ? 'Verifying...' : 'Verify'}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
      
      {step === SMSBackupStep.PHONE_INPUT && (
        <CardFooter>
          <Button variant="ghost" onClick={onCancel} className="w-full">
            Cancel
          </Button>
        </CardFooter>
      )}
    </Card>
  );
} 