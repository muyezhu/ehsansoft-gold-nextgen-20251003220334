'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function RejectForm({
  verificationId,
  userId
}: {
  verificationId: string,
  userId: string
}) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!rejectionReason.trim()) {
      setError('Please provide a reason for rejection');
      return;
    }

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
          action: 'reject',
          rejectionReason: rejectionReason.trim()
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to reject KYC verification');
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
    <div className="bg-white shadow rounded-lg overflow-hidden mt-6">
      <div className="p-4 bg-red-50 border-b border-red-100">
        <h2 className="text-lg font-medium text-red-800">Reject Verification</h2>
      </div>
      <form onSubmit={handleReject} className="p-4">
        <p className="text-gray-700 mb-4">
          If any documents are invalid or information doesn't match, reject the verification and provide a clear reason.
        </p>
        
        <div className="mb-4">
          <label htmlFor="rejectionReason" className="block text-sm font-medium text-gray-700 mb-1">
            Rejection Reason <span className="text-red-500">*</span>
          </label>
          <textarea
            id="rejectionReason"
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500"
            placeholder="Explain why the verification is being rejected"
            required
          />
        </div>
        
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
              px-4 py-2 rounded font-medium bg-red-600 text-white 
              hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2
              ${isSubmitting ? 'opacity-75 cursor-not-allowed' : ''}
            `}
          >
            {isSubmitting ? 'Processing...' : 'Reject KYC'}
          </button>
        </div>
      </form>
    </div>
  );
} 