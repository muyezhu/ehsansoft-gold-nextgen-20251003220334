import { ReactNode, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth0 } from '@/hooks/useAuth0';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Mail, AlertCircle } from 'lucide-react';

interface VerificationCheckProps {
  children: ReactNode;
  requiredForPaths?: string[];
}

/**
 * Component that checks if a user's email is verified
 * and redirects to the verification page if needed
 */
export default function VerificationCheck({ 
  children, 
  requiredForPaths = ['/trading', '/funds/deposit', '/funds/withdraw', '/automatic-buysell']
}: VerificationCheckProps) {
  const { user, isLoading } = useAuth0();
  const router = useRouter();
  const [showWarning, setShowWarning] = useState(false);
  const [currentPath, setCurrentPath] = useState('');

  useEffect(() => {
    // Update the current path
    setCurrentPath(window.location.pathname);
    
    // Check if the path requires verification
    const requiresVerification = requiredForPaths.some(path => 
      window.location.pathname.startsWith(path)
    );
    
    // Show warning if the user is not verified and the path requires verification
    if (user && !user.email_verified && requiresVerification) {
      router.push('/account/verify-email');
    } else if (user && !user.email_verified) {
      setShowWarning(true);
    }
  }, [user, router, requiredForPaths]);

  // Don't show anything during loading
  if (isLoading) {
    return <>{children}</>;
  }

  return (
    <>
      {showWarning && (
        <div className="w-full mb-4">
          <Alert className="bg-amber-50 border-amber-200">
            <Mail className="h-4 w-4 text-amber-600" />
            <AlertTitle className="text-amber-800">ایمیل شما تایید نشده است</AlertTitle>
            <AlertDescription className="text-amber-700">
              <p>برای استفاده از تمامی امکانات سایت، لطفاً ایمیل خود را تایید کنید.</p>
              <Button 
                variant="link" 
                className="p-0 h-auto font-semibold text-amber-900 mt-1"
                onClick={() => router.push('/account/verify-email')}
              >
                رفتن به صفحه تایید ایمیل
              </Button>
            </AlertDescription>
          </Alert>
        </div>
      )}
      {children}
    </>
  );
} 