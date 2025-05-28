'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useSession } from 'next-auth/react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/use-toast';
import { 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  Clock, 
  RefreshCw, 
  ChevronLeft,
  ShieldCheck,
  FileText,
  Upload,
  Loader2
} from 'lucide-react';
import { KycService, KycStatus, KycStatusData } from '@/lib/services/kyc';

// Dynamically import SumSub SDK to prevent SSR issues
const SumSubWebSdk = dynamic(
  () => import('@sumsub/websdk-react').then((mod) => mod.SumSubWebSdk),
  { ssr: false, loading: () => <SumSubSdkLoader /> }
);

function SumSubSdkLoader() {
  return (
    <div className="flex flex-col items-center justify-center h-[500px] w-full bg-muted/20 rounded-lg">
      <Loader2 className="h-8 w-8 text-primary animate-spin mb-4" />
      <p className="text-muted-foreground">Loading verification module...</p>
    </div>
  );
}

export default function KycVerificationPage() {
  const { data: session, status: sessionStatus } = useSession();
  const router = useRouter();
  const { toast } = useToast();
  
  const [loading, setLoading] = useState(true);
  const [kycStatus, setKycStatus] = useState<KycStatusData>({ status: 'NOT_SUBMITTED' });
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [resetting, setResetting] = useState(false);

  // Check if the user is authenticated
  useEffect(() => {
    if (sessionStatus === 'loading') return;
    
    if (sessionStatus !== 'authenticated') {
      router.push('/login');
    }
  }, [sessionStatus, router]);

  // Fetch the user's KYC status
  const fetchKycStatus = useCallback(async () => {
    try {
      setLoading(true);
      const status = await KycService.getStatus();
      setKycStatus(status);
    } catch (error) {
      console.error('Error fetching KYC status:', error);
      toast({
        title: 'Error',
        description: 'Failed to load verification status',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  // Get SumSub access token
  const getAccessToken = useCallback(async () => {
    try {
      const { token, expiresAt } = await KycService.getSumSubToken();
      setAccessToken(token);
      setExpiresAt(expiresAt);
      return token;
    } catch (error) {
      console.error('Error getting SumSub token:', error);
      toast({
        title: 'Error',
        description: 'Failed to initialize verification module',
        variant: 'destructive'
      });
      return null;
    }
  }, [toast]);

  // Refresh KYC status
  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchKycStatus();
    setRefreshing(false);
  };

  // Reset KYC verification
  const handleReset = async () => {
    if (!confirm('Are you sure you want to restart the verification process? This will delete your current verification data.')) {
      return;
    }
    
    setResetting(true);
    try {
      const success = await KycService.resetVerification();
      
      if (success) {
        toast({
          title: 'Success',
          description: 'Verification has been reset. You can start again.',
        });
        
        // Refresh status and token
        await fetchKycStatus();
        await getAccessToken();
      } else {
        throw new Error('Failed to reset verification');
      }
    } catch (error) {
      console.error('Error resetting verification:', error);
      toast({
        title: 'Error',
        description: 'Failed to reset verification process',
        variant: 'destructive'
      });
    } finally {
      setResetting(false);
    }
  };

  // Initialize on page load
  useEffect(() => {
    if (sessionStatus === 'authenticated') {
      fetchKycStatus();
      getAccessToken();
    }
  }, [sessionStatus, fetchKycStatus, getAccessToken]);

  // SumSub SDK callbacks
  const sumsubAccessTokenGetter = useCallback(() => {
    // If token is still valid, return it
    if (accessToken && expiresAt && Date.now() < expiresAt) {
      return Promise.resolve(accessToken);
    }
    
    // Otherwise get a new token
    return getAccessToken();
  }, [accessToken, expiresAt, getAccessToken]);

  const onMessageHandler = useCallback((type: string, payload: any) => {
    console.log('SumSub message:', type, payload);
    
    // Handle specific message types
    switch (type) {
      case 'idCheck.applicantReviewed':
      case 'idCheck.applicantApproved':
      case 'idCheck.applicantRejected':
        // Refresh status when verification state changes
        fetchKycStatus();
        break;
      
      case 'idCheck.onError':
        toast({
          title: 'Verification Error',
          description: payload.message || 'An error occurred during verification',
          variant: 'destructive'
        });
        break;
    }
  }, [fetchKycStatus, toast]);

  // Show loading state
  if (loading && sessionStatus !== 'loading') {
    return (
      <div className="container mx-auto py-8">
        <div className="max-w-3xl mx-auto">
          <Link
            href="/dashboard"
            className="inline-flex items-center text-sm text-primary hover:text-primary/80 mb-6"
          >
            <ChevronLeft className="mr-1 h-4 w-4" /> Back to Dashboard
          </Link>
          
          <Card>
            <CardHeader>
              <Skeleton className="h-8 w-[250px] mb-2" />
              <Skeleton className="h-4 w-[350px]" />
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Skeleton className="h-[400px] w-full" />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Show different content based on KYC status
  const renderVerificationContent = () => {
    switch (kycStatus.status) {
      case 'VERIFIED':
        return (
          <div className="text-center py-8">
            <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-green-100 mb-4">
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Verification Complete</h2>
            <p className="text-gray-500 mb-8 max-w-md mx-auto">
              Your identity has been verified. You now have full access to all platform features.
            </p>
            <Button asChild>
              <Link href="/dashboard">Return to Dashboard</Link>
            </Button>
          </div>
        );
      
      case 'REJECTED':
        return (
          <div className="text-center py-8">
            <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-red-100 mb-4">
              <XCircle className="h-8 w-8 text-red-600" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Verification Rejected</h2>
            <p className="text-gray-500 mb-4 max-w-md mx-auto">
              Unfortunately, your verification was not approved.
            </p>
            
            {kycStatus.rejectionReason && (
              <Alert variant="destructive" className="mb-6 max-w-md mx-auto">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Reason for rejection</AlertTitle>
                <AlertDescription>{kycStatus.rejectionReason}</AlertDescription>
              </Alert>
            )}
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button variant="outline" onClick={handleReset} disabled={resetting}>
                {resetting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Resetting...
                  </>
                ) : (
                  <>
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Try Again
                  </>
                )}
              </Button>
              <Button asChild>
                <Link href="/dashboard">Return to Dashboard</Link>
              </Button>
            </div>
          </div>
        );
      
      case 'PENDING':
        return (
          <div className="text-center py-8">
            <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-yellow-100 mb-4">
              <Clock className="h-8 w-8 text-yellow-600" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Verification In Progress</h2>
            <p className="text-gray-500 mb-6 max-w-md mx-auto">
              Your verification is being reviewed by our team. This usually takes 1-2 business days. 
              You'll be notified once the review is complete.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button variant="outline" onClick={handleRefresh} disabled={refreshing}>
                {refreshing ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Refreshing...
                  </>
                ) : (
                  <>
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Refresh Status
                  </>
                )}
              </Button>
              <Button asChild>
                <Link href="/dashboard">Return to Dashboard</Link>
              </Button>
            </div>
          </div>
        );
      
      default: // NOT_SUBMITTED or any other state
        return (
          <div className="space-y-6">
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Important</AlertTitle>
              <AlertDescription>
                Please have your identity document (passport, ID card, or driver's license) ready for the verification process.
                Make sure you're in a well-lit area for any required selfie photos.
              </AlertDescription>
            </Alert>
            
            <Tabs defaultValue="sumsub" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="sumsub">SumSub Verification</TabsTrigger>
                <TabsTrigger value="manual">Manual Upload</TabsTrigger>
              </TabsList>
              
              <TabsContent value="sumsub" className="space-y-4">
                <div className="bg-muted/20 rounded-lg p-4 mb-4">
                  <h3 className="font-medium mb-2">What to expect:</h3>
                  <ul className="list-disc pl-5 space-y-1 text-sm">
                    <li>You'll be guided through a step-by-step verification process</li>
                    <li>You'll need to upload photos of your ID document</li>
                    <li>You may be asked to take a selfie or short video</li>
                    <li>The process typically takes 3-5 minutes</li>
                  </ul>
                </div>
                
                {accessToken ? (
                  <div className="border rounded-lg overflow-hidden">
                    <SumSubWebSdk
                      accessToken={accessToken}
                      expirationHandler={getAccessToken}
                      config={{
                        lang: 'en',
                        uiConf: {
                          customCssStr: `
                            body { font-family: system-ui, sans-serif; }
                            .smsb-title { color: #0f172a; }
                          `,
                          yourCompanyName: 'MelliGold'
                        }
                      }}
                      options={{ addViewportTag: false, adaptIframeHeight: true }}
                      onMessage={onMessageHandler}
                      onError={(error) => {
                        console.error('SumSub SDK error:', error);
                        toast({
                          title: 'Error',
                          description: 'Failed to load verification module',
                          variant: 'destructive'
                        });
                      }}
                    />
                  </div>
                ) : (
                  <SumSubSdkLoader />
                )}
              </TabsContent>
              
              <TabsContent value="manual">
                <div className="text-center py-8">
                  <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-blue-100 mb-4">
                    <Upload className="h-8 w-8 text-blue-600" />
                  </div>
                  <h2 className="text-xl font-semibold text-gray-900 mb-2">Manual Document Upload</h2>
                  <p className="text-gray-500 mb-6 max-w-md mx-auto">
                    If you prefer to manually upload your verification documents, you can use our alternative verification process.
                  </p>
                  
                  <Button asChild>
                    <Link href="/kyc/upload">
                      Continue to Manual Upload
                    </Link>
                  </Button>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        );
    }
  };

  return (
    <div className="container mx-auto py-8">
      <div className="max-w-3xl mx-auto">
        <Link
          href="/dashboard"
          className="inline-flex items-center text-sm text-primary hover:text-primary/80 mb-6"
        >
          <ChevronLeft className="mr-1 h-4 w-4" /> Back to Dashboard
        </Link>
        
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" />
              Identity Verification
            </CardTitle>
            <CardDescription>
              Verify your identity to gain full access to MelliGold platform features
            </CardDescription>
          </CardHeader>
          <CardContent>
            {renderVerificationContent()}
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 