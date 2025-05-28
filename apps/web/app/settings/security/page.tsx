'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Shield, LockIcon, KeyIcon, AlertTriangle, ExternalLink, CheckCircle, Loader2 } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/components/ui/use-toast';
import { SecurityService, TwoFactorStatus } from '@/lib/services/security';

export default function SecuritySettingsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { toast } = useToast();
  
  const [isLoading, setIsLoading] = useState(true);
  const [twoFactorStatus, setTwoFactorStatus] = useState<TwoFactorStatus>({ enabled: false });
  const [activeSessions, setActiveSessions] = useState<number>(0);
  
  useEffect(() => {
    if (status === 'loading') return;
    
    if (status !== 'authenticated') {
      router.push('/login');
      return;
    }
    
    fetchSecurityData();
  }, [status, router]);
  
  const fetchSecurityData = async () => {
    setIsLoading(true);
    try {
      // Get 2FA status
      const twoFactorStatus = await SecurityService.getTwoFactorStatus();
      setTwoFactorStatus(twoFactorStatus);
      
      // Get active sessions
      const sessions = await SecurityService.getActiveSessions();
      setActiveSessions(sessions.length);
    } catch (error) {
      console.error('Error fetching security data:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch security settings',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  if (isLoading && status !== 'loading') {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }
  
  return (
    <div className="container mx-auto py-8">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">Security Settings</h1>
        
        <div className="space-y-8">
          {/* Two-Factor Authentication */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" />
                Two-Factor Authentication
              </CardTitle>
              <CardDescription>
                Add an extra layer of security to your account by requiring a verification code in addition to your password.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {twoFactorStatus.enabled ? (
                    <>
                      <CheckCircle className="h-5 w-5 text-green-500" />
                      <span className="text-green-700 font-medium">Enabled</span>
                      <span className="text-sm text-muted-foreground ml-2">
                        ({twoFactorStatus.method === 'APP' ? 'Authenticator App' : 'SMS'})
                      </span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-5 w-5 text-amber-500" />
                      <span className="text-amber-700 font-medium">Not enabled</span>
                    </>
                  )}
                </div>
                <Button asChild>
                  <Link href="/settings/security/two-factor">
                    {twoFactorStatus.enabled ? 'Manage' : 'Enable'}
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
          
          {/* Password */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <LockIcon className="h-5 w-5 text-primary" />
                Password
              </CardTitle>
              <CardDescription>
                Update your password to keep your account secure.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span>Last changed: </span>
                  <span className="text-sm text-muted-foreground">Not available</span>
                </div>
                <Button asChild>
                  <Link href="/settings/security/password">
                    Change Password
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
          
          {/* Active Sessions */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <KeyIcon className="h-5 w-5 text-primary" />
                Active Sessions
              </CardTitle>
              <CardDescription>
                Manage devices and browsers that are currently logged in to your account.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span>Current sessions: </span>
                  <span className="text-sm text-muted-foreground">{activeSessions} active</span>
                </div>
                <Button asChild>
                  <Link href="/settings/security/sessions">
                    Manage Sessions
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
          
          {/* Security Log */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ExternalLink className="h-5 w-5 text-primary" />
                Security Log
              </CardTitle>
              <CardDescription>
                View a log of important security events related to your account.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild>
                <Link href="/settings/security/log">
                  View Security Log
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}