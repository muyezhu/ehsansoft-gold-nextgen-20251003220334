/**
 * API client functions for admin KYC endpoints
 */

// For client-side authentication
import { useAuth0 } from '@/hooks/useAuth0';

export interface KYCVerification {
  id: number;
  user_id: string;
  applicant_id: string;
  status: string;
  level_name?: string;
  rejection_reason?: string;
  created_at: string;
  updated_at?: string;
  user_name?: string;
  user_email?: string;
}

export interface KYCListResponse {
  items: KYCVerification[];
  total: number;
  page: number;
  pages: number;
  has_next: boolean;
  has_prev: boolean;
}

export interface KYCUpdateRequest {
  status: 'NOT_SUBMITTED' | 'PENDING' | 'IN_REVIEW' | 'VERIFIED' | 'REJECTED';
  rejection_reason?: string;
}

// Helper function to get auth header
async function getAuthHeader() {
  const { getAccessTokenSilently } = useAuth0();
  const token = await getAccessTokenSilently();
  
  return {
    'Authorization': `Bearer ${token}`
  };
}

/**
 * Get a paginated list of KYC verifications
 */
export async function getKycVerifications(
  page = 1,
  limit = 20,
  status?: string,
  userId?: string
): Promise<KYCListResponse> {
  const authHeader = await getAuthHeader();
  
  // Build query params
  const params = new URLSearchParams();
  params.append('page', page.toString());
  params.append('limit', limit.toString());
  
  if (status) {
    params.append('status', status);
  }
  
  if (userId) {
    params.append('user_id', userId);
  }
  
  const response = await fetch(`/api/admin/kyc?${params.toString()}`, {
    headers: {
      ...authHeader
    },
  });
  
  if (!response.ok) {
    throw new Error('Failed to fetch KYC verifications');
  }
  
  return response.json();
}

/**
 * Get details of a specific KYC verification
 */
export async function getKycVerificationById(id: number): Promise<KYCVerification> {
  const authHeader = await getAuthHeader();
  
  const response = await fetch(`/api/admin/kyc/${id}`, {
    headers: {
      ...authHeader
    },
  });
  
  if (!response.ok) {
    throw new Error(`Failed to fetch KYC verification with ID ${id}`);
  }
  
  return response.json();
}

/**
 * Update a KYC verification status
 */
export async function updateKycVerification(
  id: number,
  data: KYCUpdateRequest
): Promise<KYCVerification> {
  const authHeader = await getAuthHeader();
  
  const response = await fetch(`/api/admin/kyc/${id}`, {
    method: 'PATCH',
    headers: {
      ...authHeader,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });
  
  if (!response.ok) {
    throw new Error(`Failed to update KYC verification with ID ${id}`);
  }
  
  return response.json();
} 