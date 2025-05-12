'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function ApproveForm({ 
  verificationId, 
  userId 
}: { 
  verificationId: string, 
  userId: string 
}) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch('/api/admin/kyc/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          verificationId,
          userId,
          action: 'approve'
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to approve KYC verification');
      }

      // Refresh the page to show the updated status
      router.refresh();
      
      // Navigate back to the KYC management page
      router.push('/admin/kyc');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white shadow rounded-lg overflow-hidden">
      <div className="p-4 bg-green-50 border-b border-green-100">
        <h2 className="text-lg font-medium text-green-800">Approve Verification</h2>
      </div>
      <form onSubmit={handleApprove} className="p-4">
        <p className="text-gray-700 mb-4">
          Approve this KYC verification if all provided documents appear valid and the information matches.
        </p>
        
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}
        
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className={`
              px-4 py-2 rounded font-medium bg-green-600 text-white 
              hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2
              ${isSubmitting ? 'opacity-75 cursor-not-allowed' : ''}
            `}
          >
            {isSubmitting ? 'Processing...' : 'Approve KYC'}
          </button>
        </div>
      </form>
    </div>
  );
} 