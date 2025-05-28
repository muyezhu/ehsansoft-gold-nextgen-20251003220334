"use client";

import { useState, useEffect, useRef } from 'react';
import { KycService, KycStatus, KycVerificationStatus } from '@/lib/services/KycService';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useClientTranslation } from '@/i18n/config';
import { Loader2, AlertCircle, CheckCircle, Upload, RefreshCw } from 'lucide-react';

// SumSub SDK types
declare global {
  interface Window {
    SumsubWebSdk?: {
      init: (options: any) => any;
    }
  }
}

interface KycVerificationProps {
  onVerificationStatusChange?: (status: KycVerificationStatus) => void;
}

export function KycVerification({ onVerificationStatusChange }: KycVerificationProps) {
  const { t } = useClientTranslation();
  const [status, setStatus] = useState<KycVerificationStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'sumsub' | 'manual'>('sumsub');
  const [sumsubInitialized, setSumsubInitialized] = useState(false);
  const sumsubContainerRef = useRef<HTMLDivElement>(null);
  const kycService = new KycService();
  
  // Helper function to ensure we always have a string for translation outputs
  const safeTranslate = (key: string): string => {
    const result = t(key);
    return typeof result === 'string' ? result : key;
  };
  
  // Initialize and load status
  useEffect(() => {
    const loadStatus = async () => {
      try {
        setLoading(true);
        const status = await kycService.getVerificationStatus();
        setStatus(status);
        if (onVerificationStatusChange) {
          onVerificationStatusChange(status);
        }
      } catch (err) {
        setError('Failed to load verification status. Please try again later.');
        console.error('Error loading KYC status:', err);
      } finally {
        setLoading(false);
      }
    };
    
    loadStatus();
  }, []);
  
  // Initialize SumSub when the component mounts and status is ready
  useEffect(() => {
    let sumsubInstance: any = null;
    
    const initializeSumsub = async () => {
      if (!status || sumsubInitialized || !sumsubContainerRef.current || activeTab !== 'sumsub') {
        return;
      }
      
      try {
        // Load SumSub SDK script
        if (!window.SumsubWebSdk) {
          const script = document.createElement('script');
          script.src = 'https://static.sumsub.com/idensic/static/sns-websdk-builder.js';
          script.async = true;
          script.onload = () => loadSumsubSDK();
          document.body.appendChild(script);
        } else {
          loadSumsubSDK();
        }
      } catch (err) {
        console.error('Error initializing SumSub:', err);
        setError('Failed to initialize identity verification. Please try the manual option.');
      }
    };
    
    const loadSumsubSDK = async () => {
      try {
        const { token } = await kycService.getSumsubToken();
        
        if (window.SumsubWebSdk && sumsubContainerRef.current) {
          sumsubInstance = window.SumsubWebSdk.init({
            accessToken: token,
            expirationHandler: async () => {
              // Get a new token when the current one expires
              try {
                const { token: newToken } = await kycService.getSumsubToken();
                sumsubInstance.updateAccessToken(newToken);
              } catch (err) {
                console.error('Failed to refresh SumSub token:', err);
              }
            },
            onMessage: (type: string, payload: any) => {
              console.log('SumSub message:', type, payload);
              if (type === 'idCheck.applicantStatus') {
                refreshStatus();
              }
            },
            onError: (error: any) => {
              console.error('SumSub error:', error);
              setError('Verification error: ' + (error.message || 'Unknown error'));
            }
          });
          
          sumsubInstance.launch('#sumsub-container');
          setSumsubInitialized(true);
        }
      } catch (err) {
        console.error('Error loading SumSub SDK:', err);
        setError('Failed to initialize identity verification. Please try the manual option.');
      }
    };
    
    initializeSumsub();
    
    return () => {
      // Cleanup SumSub when component unmounts
      if (sumsubInstance) {
        sumsubInstance.destroy();
      }
    };
  }, [status, activeTab, sumsubInitialized]);
  
  const refreshStatus = async () => {
    try {
      setLoading(true);
      const updatedStatus = await kycService.getVerificationStatus();
      setStatus(updatedStatus);
      if (onVerificationStatusChange) {
        onVerificationStatusChange(updatedStatus);
      }
    } catch (err) {
      console.error('Error refreshing KYC status:', err);
    } finally {
      setLoading(false);
    }
  };
  
  const resetVerification = async () => {
    try {
      setLoading(true);
      await kycService.resetVerification();
      await refreshStatus();
      
      // Reset SumSub
      setSumsubInitialized(false);
      
      // Switch to SumSub tab by default
      setActiveTab('sumsub');
    } catch (err) {
      setError('Failed to reset verification. Please try again later.');
      console.error('Error resetting verification:', err);
    } finally {
      setLoading(false);
    }
  };
  
  const renderStatusAlert = () => {
    if (!status) return null;
    
    switch (status.status) {
      case KycStatus.APPROVED:
        return (
          <Alert className="mb-4 bg-green-50 border-green-200">
            <CheckCircle className="h-4 w-4 text-green-500" />
            <AlertTitle>{safeTranslate('kyc.verificationApproved')}</AlertTitle>
            <AlertDescription>{safeTranslate('kyc.verificationApprovedDesc')}</AlertDescription>
          </Alert>
        );
      case KycStatus.REJECTED:
        return (
          <Alert className="mb-4 bg-red-50 border-red-200">
            <AlertCircle className="h-4 w-4 text-red-500" />
            <AlertTitle>{safeTranslate('kyc.verificationRejected')}</AlertTitle>
            <AlertDescription>
              {status.message || safeTranslate('kyc.verificationRejectedDesc')}
              <Button 
                variant="outline" 
                size="sm" 
                className="mt-2"
                onClick={resetVerification}
                disabled={loading}
              >
                {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
                {safeTranslate('kyc.tryAgain')}
              </Button>
            </AlertDescription>
          </Alert>
        );
      case KycStatus.PENDING:
      case KycStatus.IN_REVIEW:
        return (
          <Alert className="mb-4 bg-blue-50 border-blue-200">
            <Loader2 className="h-4 w-4 text-blue-500 animate-spin" />
            <AlertTitle>{safeTranslate('kyc.verificationPending')}</AlertTitle>
            <AlertDescription>{safeTranslate('kyc.verificationPendingDesc')}</AlertDescription>
          </Alert>
        );
      case KycStatus.ADDITIONAL_INFO_REQUIRED:
        return (
          <Alert className="mb-4 bg-amber-50 border-amber-200">
            <AlertCircle className="h-4 w-4 text-amber-500" />
            <AlertTitle>{safeTranslate('kyc.additionalInfoRequired')}</AlertTitle>
            <AlertDescription>
              {status.message || safeTranslate('kyc.additionalInfoRequiredDesc')}
            </AlertDescription>
          </Alert>
        );
      default:
        return null;
    }
  };
  
  if (loading && !status) {
    return (
      <div className="flex justify-center items-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }
  
  // If the user is already verified or verification is in progress, just show the status
  if (status && [KycStatus.APPROVED, KycStatus.PENDING, KycStatus.IN_REVIEW].includes(status.status)) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{safeTranslate('kyc.identityVerification')}</CardTitle>
          <CardDescription>{safeTranslate('kyc.identityVerificationDesc')}</CardDescription>
        </CardHeader>
        <CardContent>
          {renderStatusAlert()}
        </CardContent>
      </Card>
    );
  }
  
  // If verification was rejected or additional info required, or not started, show the verification options
  return (
    <Card>
      <CardHeader>
        <CardTitle>{safeTranslate('kyc.identityVerification')}</CardTitle>
        <CardDescription>{safeTranslate('kyc.identityVerificationDesc')}</CardDescription>
      </CardHeader>
      <CardContent>
        {error && (
          <Alert className="mb-4 bg-red-50 border-red-200">
            <AlertCircle className="h-4 w-4 text-red-500" />
            <AlertTitle>{safeTranslate('common.error')}</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        
        {renderStatusAlert()}
        
        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'sumsub' | 'manual')}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="sumsub">{safeTranslate('kyc.automaticVerification')}</TabsTrigger>
            <TabsTrigger value="manual">{safeTranslate('kyc.manualVerification')}</TabsTrigger>
          </TabsList>
          
          <TabsContent value="sumsub">
            <div className="min-h-[400px] mb-4">
              <div id="sumsub-container" ref={sumsubContainerRef} style={{ height: '500px' }}></div>
            </div>
          </TabsContent>
          
          <TabsContent value="manual">
            <div className="p-4 text-center border rounded-md min-h-[200px] flex flex-col items-center justify-center">
              <Upload className="h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium mb-2">{safeTranslate('kyc.uploadDocuments')}</h3>
              <p className="text-sm text-gray-500 mb-4">{safeTranslate('kyc.uploadDocumentsDesc')}</p>
              <Button variant="outline" onClick={() => { /* Implement manual upload flow */ }}>
                {safeTranslate('kyc.startManualVerification')}
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
      <CardFooter className="flex justify-between">
        <p className="text-xs text-gray-500">
          {safeTranslate('kyc.privacyNotice')}
        </p>
      </CardFooter>
    </Card>
  );
} 