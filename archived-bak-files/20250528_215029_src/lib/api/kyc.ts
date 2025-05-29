import { fetcher } from './fetcher';

export interface KycVerification {
  user_id: string;
  status: 'PENDING' | 'VERIFIED' | 'REJECTED';
  document_type: 'ID_CARD' | 'PASSPORT' | 'DRIVER_LICENSE';
  document_front: string;
  document_back?: string;
  selfie: string;
  created_at: string;
  updated_at: string;
  rejection_reason?: string;
  user: {
    id: string;
    name: string;
    email: string;
    phone: string;
    national_id: string;
    profile_image?: string;
  };
}

/**
 * Get all KYC verifications
 */
export async function getKycVerifications(): Promise<KycVerification[]> {
  return fetcher('/api/admin/kyc/verifications', {
    method: 'GET',
  });
}

/**
 * Get a specific KYC verification by user ID
 */
export async function getKycVerificationById(userId: string): Promise<KycVerification> {
  return fetcher(`/api/admin/kyc/verifications/${userId}`, {
    method: 'GET',
  });
}

/**
 * Approve a KYC verification
 */
export async function approveKyc(userId: string): Promise<{ success: boolean }> {
  return fetcher(`/api/admin/kyc/verifications/${userId}/approve`, {
    method: 'POST',
  });
}

/**
 * Reject a KYC verification with a reason
 */
export async function rejectKyc(
  userId: string, 
  rejectionReason: string
): Promise<{ success: boolean }> {
  return fetcher(`/api/admin/kyc/verifications/${userId}/reject`, {
    method: 'POST',
    body: JSON.stringify({ rejectionReason }),
  });
}

/**
 * Upload KYC documents
 */
export async function uploadKycDocuments(
  documentType: 'ID_CARD' | 'PASSPORT' | 'DRIVER_LICENSE',
  documentFront: File,
  documentBack?: File,
  selfie: File
): Promise<{ success: boolean; verification_id: string }> {
  const formData = new FormData();
  formData.append('documentType', documentType);
  formData.append('documentFront', documentFront);
  if (documentBack) {
    formData.append('documentBack', documentBack);
  }
  formData.append('selfie', selfie);

  return fetcher('/api/user/kyc/upload', {
    method: 'POST',
    body: formData,
    headers: {
      // Don't set Content-Type here, it will be automatically set with boundary
    },
  });
}

/**
 * Get the current user's KYC verification status
 */
export async function getUserKycStatus(): Promise<{
  status: 'NOT_SUBMITTED' | 'PENDING' | 'VERIFIED' | 'REJECTED';
  rejection_reason?: string;
  last_updated?: string;
}> {
  return fetcher('/api/user/kyc/status', {
    method: 'GET',
  });
} 