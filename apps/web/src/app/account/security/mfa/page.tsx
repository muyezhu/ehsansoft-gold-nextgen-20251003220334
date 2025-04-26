'use client';

import { Suspense } from 'react';
import { TwoFactorSetup } from '@/components/security/TwoFactorSetup';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Two-Factor Authentication - MelliGold',
  description: 'Configure two-factor authentication for your MelliGold account',
};

function LoadingState() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Two-Factor Authentication</CardTitle>
        <CardDescription>Loading authentication settings</CardDescription>
      </CardHeader>
      <CardContent className="flex justify-center items-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </CardContent>
    </Card>
  );
}

export default function TwoFactorAuthPage() {
  return (
    <div className="container max-w-3xl py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Security Settings</h1>
        <p className="text-muted-foreground mt-2">
          Manage your account security and authentication methods
        </p>
      </div>
      
      <Suspense fallback={<LoadingState />}>
        <TwoFactorSetup />
      </Suspense>
    </div>
  );
} 