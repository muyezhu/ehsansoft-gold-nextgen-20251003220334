import React from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import CMSListing from '@/components/admin/CMSListing';

export const metadata = {
  title: 'Content Management | MelliGold Admin',
  description: 'Manage content for the MelliGold platform',
};

export default async function CMSPage() {
  const session = await getSession();
  
  // Check if user is authenticated and is an admin
  if (!session || session.user.role !== 'admin') {
    redirect('/login?callbackUrl=/admin/cms');
  }
  
  return (
    <main className="p-6">
      <CMSListing />
    </main>
  );
} 