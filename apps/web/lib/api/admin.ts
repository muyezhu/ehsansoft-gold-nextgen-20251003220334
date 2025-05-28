/**
 * API client functions for admin KYC endpoints
 */

// For client-side authentication
import { useAuth0 } from '@/hooks/useAuth0';
import { BaseApiService } from './base';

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

export interface AuditLogItem {
  id: string;
  timestamp: string;
  user_id: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  details: any;
  metadata: any;
  ip_address: string | null;
  previous_hash: string | null;
  hash: string;
  user?: {
    id: string;
    name: string;
    email: string;
  } | null;
}

export interface AuditLogFilter {
  userId?: string;
  resourceType?: string;
  resourceId?: string;
  action?: string;
  startDate?: string;
  endDate?: string;
  limit?: number;
  offset?: number;
  search?: string;
}

export interface AuditLogResponse {
  logs: AuditLogItem[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
  };
  chainValid?: boolean;
}

export interface ChainVerificationResponse {
  valid: boolean;
  message?: string;
}

export class AdminService extends BaseApiService {
  /**
   * Get audit logs with optional filtering
   */
  static async getAuditLogs(filters: AuditLogFilter = {}): Promise<AuditLogResponse> {
    const params: Record<string, string> = {};

    // Add all defined filters to params
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined) {
        params[key] = String(value);
      }
    });

    return this.get<AuditLogResponse>('/api/admin/audit', params);
  }

  /**
   * Verify the integrity of the audit log chain
   */
  static async verifyAuditLogChain(): Promise<ChainVerificationResponse> {
    return this.get<ChainVerificationResponse>('/api/admin/audit/verify-chain');
  }

  /**
   * Get details of a specific audit log entry
   */
  static async getAuditLogDetails(logId: string): Promise<AuditLogItem> {
    return this.get<AuditLogItem>(`/api/admin/audit/${logId}`);
  }

  /**
   * Export audit logs as CSV
   * Returns a URL to download the exported file
   */
  static async exportAuditLogs(filters: AuditLogFilter = {}): Promise<{ downloadUrl: string }> {
    const params: Record<string, string> = {};

    // Add all defined filters to params
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined) {
        params[key] = String(value);
      }
    });

    return this.get<{ downloadUrl: string }>('/api/admin/audit/export', params);
  }
} 