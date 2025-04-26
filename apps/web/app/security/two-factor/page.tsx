import { Suspense } from 'react';
import { getSession, withPageAuthRequired } from '@auth0/nextjs-auth0';
import TwoFactorClient from './two-factor-client';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

export const metadata = {
  title: 'Two-Factor Authentication - MelliGold',
  description: 'Secure your account with two-factor authentication',
};

async function getUserData() {
  const session = await getSession();
  
  // If user is not authenticated, return null
  if (!session?.user) {
    return null;
  }
  
  // In a real app, you'd fetch the user's 2FA status from your database
  // For now, we'll use a dummy implementation
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/users/me`, {
      headers: {
        'Authorization': `Bearer ${session.accessToken}`,
      },
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch user data');
    }
    
    const userData = await response.json();
    
    return {
      user: session.user,
      twoFactorEnabled: userData.twoFactorEnabled || false,
      hasBackupPhone: userData.hasBackupPhone || false,
    };
  } catch (error) {
    console.error('Error fetching user data:', error);
    
    // Fallback to using session data only
    return {
      user: session.user,
      twoFactorEnabled: false,
      hasBackupPhone: false,
    };
  }
}

export default withPageAuthRequired(
  async function TwoFactorPage() {
    const userData = await getUserData();
    
    return (
      <div className="container max-w-4xl py-10">
        <h1 className="text-3xl font-bold mb-6">Two-Factor Authentication</h1>
        
        <Suspense fallback={<LoadingSpinner />}>
          <TwoFactorClient userData={userData} />
        </Suspense>
      </div>
    );
  },
  { returnTo: '/security/two-factor' }
); 