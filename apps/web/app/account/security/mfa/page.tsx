"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image'; // Added import
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';

export default function MFAPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [isMFAEnabled, setIsMFAEnabled] = useState(false);
  const [showQRCode, setShowQRCode] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [qrCodeData, setQrCodeData] = useState('');
  const [secret, setSecret] = useState('');
  const [error, setError] = useState('');
  const router = useRouter();

  // Simulate loading and checking if MFA is enabled
  useEffect(() => {
    setTimeout(() => {
      setIsLoading(false);
      // This would be a fetch to check if the user has MFA enabled
    }, 1500);
  }, []);

  const enableMFA = async () => {
    setIsLoading(true);
    try {
      // This would be a fetch to generate a new MFA secret and QR code
      setTimeout(() => {
        setSecret('EXAMPLEKEY123456');
        setQrCodeData('data:image/png;base64,iVBORw0KGgoAAA...');
        setShowQRCode(true);
        setIsLoading(false);
      }, 1000);
    } catch (error) {
      setError('Failed to enable MFA. Please try again.');
      setIsLoading(false);
    }
  };

  const verifyAndEnableMFA = async () => {
    setIsLoading(true);
    try {
      // This would be a fetch to verify the code and enable MFA
      setTimeout(() => {
        setIsMFAEnabled(true);
        setShowQRCode(false);
        setIsLoading(false);
      }, 1000);
    } catch (error) {
      setError('Invalid verification code. Please try again.');
      setIsLoading(false);
    }
  };

  const disableMFA = async () => {
    setIsLoading(true);
    try {
      // This would be a fetch to disable MFA
      setTimeout(() => {
        setIsMFAEnabled(false);
        setIsLoading(false);
      }, 1000);
    } catch (error) {
      setError('Failed to disable MFA. Please try again.');
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Two-Factor Authentication</h1>
      
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}
      
      {!isMFAEnabled ? (
        <>
          {!showQRCode ? (
            <div className="bg-white p-6 rounded-lg shadow-md">
              <h2 className="text-xl font-semibold mb-4">Enhance Your Account Security</h2>
              <p className="mb-4">
                Two-factor authentication adds an extra layer of security to your account. Once enabled, 
                you'll need to provide both your password and a verification code from your phone.
              </p>
              <Button onClick={enableMFA} className="mt-2">
                Enable Two-Factor Authentication
              </Button>
            </div>
          ) : (
            <div className="bg-white p-6 rounded-lg shadow-md">
              <h2 className="text-xl font-semibold mb-4">Set Up Two-Factor Authentication</h2>
              <p className="mb-4">
                Scan this QR code with your authenticator app (like Google Authenticator or Authy):
              </p>
              
              <div className="mb-6 flex justify-center">
                {qrCodeData && (
                  <Image
                    src={qrCodeData}
                    alt="QR Code"
                    width={192} // from w-48 (48 * 4 = 192)
                    height={192} // from h-48
                    className="w-48 h-48" // Keep className for any other styling or if needed
                  />
                )}
              </div>
              
              <p className="mb-4">
                Or manually enter this key into your app: <strong>{secret}</strong>
              </p>
              
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">
                  Verification Code
                </label>
                <input
                  type="text"
                  className="w-full p-2 border rounded"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  placeholder="Enter the 6-digit code"
                />
              </div>
              
              <div className="flex space-x-4">
                <Button onClick={verifyAndEnableMFA} disabled={verificationCode.length !== 6}>
                  Verify and Enable
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setShowQRCode(false)}
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-xl font-semibold mb-4">Two-Factor Authentication is Enabled</h2>
          <p className="mb-4">
            Your account is now protected with two-factor authentication. You'll need to provide a 
            verification code from your authenticator app when you sign in.
          </p>
          <Button variant="destructive" onClick={disableMFA}>
            Disable Two-Factor Authentication
          </Button>
        </div>
      )}
    </div>
  );
} 