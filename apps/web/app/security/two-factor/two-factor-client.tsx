'use client';

import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ShieldCheck, ShieldOff, Smartphone } from 'lucide-react';
import { TwoFactorSetup } from '@/components/security/TwoFactorSetup';
import { DisableTwoFactor } from '@/components/security/DisableTwoFactor';
import { SMSBackup } from '@/components/security/SMSBackup';

type UserData = {
  user: {
    name: string;
    email: string;
  };
  twoFactorEnabled: boolean;
  hasBackupPhone: boolean;
};

type TwoFactorClientProps = {
  userData: UserData;
};

export default function TwoFactorClient({ userData }: TwoFactorClientProps) {
  const [showSetup, setShowSetup] = useState(false);
  const [showDisable, setShowDisable] = useState(false);
  const [showSmsSetup, setShowSmsSetup] = useState(false);
  const [isEnabled, setIsEnabled] = useState(userData.twoFactorEnabled);
  const [hasBackup, setHasBackup] = useState(userData.hasBackupPhone);
  
  const handleSetupComplete = () => {
    setShowSetup(false);
    setIsEnabled(true);
  };
  
  const handleDisableComplete = () => {
    setShowDisable(false);
    setIsEnabled(false);
  };
  
  const handleSmsSetupComplete = () => {
    setShowSmsSetup(false);
    setHasBackup(true);
  };
  
  if (showSetup) {
    return (
      <TwoFactorSetup 
        onComplete={handleSetupComplete} 
        onCancel={() => setShowSetup(false)} 
      />
    );
  }
  
  if (showDisable) {
    return (
      <DisableTwoFactor 
        onComplete={handleDisableComplete} 
        onCancel={() => setShowDisable(false)} 
      />
    );
  }
  
  if (showSmsSetup) {
    return (
      <SMSBackup 
        onComplete={handleSmsSetupComplete} 
        onCancel={() => setShowSmsSetup(false)} 
      />
    );
  }
  
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>App-Based Authentication</CardTitle>
            <CardDescription>
              Use an authenticator app to generate verification codes
            </CardDescription>
          </div>
          {isEnabled ? (
            <Badge variant="success" className="flex items-center gap-1">
              <ShieldCheck className="w-4 h-4" />
              Enabled
            </Badge>
          ) : (
            <Badge variant="outline" className="flex items-center gap-1">
              <ShieldOff className="w-4 h-4" />
              Disabled
            </Badge>
          )}
        </CardHeader>
        <CardContent>
          <p className="mb-4">
            Two-factor authentication adds an extra layer of security to your account.
            Once enabled, you'll need to enter a code from your authentication app when
            signing in, even if you know your password.
          </p>
          
          {isEnabled ? (
            <Button variant="destructive" onClick={() => setShowDisable(true)}>
              Disable Two-Factor Authentication
            </Button>
          ) : (
            <Button onClick={() => setShowSetup(true)}>
              Enable Two-Factor Authentication
            </Button>
          )}
        </CardContent>
      </Card>
      
      {isEnabled && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>SMS Backup</CardTitle>
              <CardDescription>
                Add a phone number as a backup method
              </CardDescription>
            </div>
            {hasBackup ? (
              <Badge variant="success" className="flex items-center gap-1">
                <Smartphone className="w-4 h-4" />
                Added
              </Badge>
            ) : (
              <Badge variant="outline" className="flex items-center gap-1">
                <Smartphone className="w-4 h-4" />
                Not Added
              </Badge>
            )}
          </CardHeader>
          <CardContent>
            <p className="mb-4">
              Add a phone number to receive verification codes via SMS if you don't have
              access to your authentication app.
            </p>
            
            {hasBackup ? (
              <div className="flex gap-2">
                <Button variant="outline">
                  Change Phone Number
                </Button>
                <Button variant="destructive">
                  Remove Phone Number
                </Button>
              </div>
            ) : (
              <Button onClick={() => setShowSmsSetup(true)}>
                Add Phone Number
              </Button>
            )}
          </CardContent>
        </Card>
      )}
      
      {isEnabled && (
        <Card>
          <CardHeader>
            <CardTitle>Recovery Codes</CardTitle>
            <CardDescription>
              Use recovery codes to access your account if you lose your authentication device
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="mb-4">
              Recovery codes are one-time use codes that allow you to sign in if you don't have
              access to your authentication app or phone.
            </p>
            
            <div className="flex gap-2">
              <Button variant="outline">
                View Recovery Codes
              </Button>
              <Button>
                Generate New Codes
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
} 