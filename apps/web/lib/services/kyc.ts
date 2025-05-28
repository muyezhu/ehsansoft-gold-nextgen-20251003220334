import { getAuthToken } from '@/lib/utils';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export type KycStatus = 'NOT_SUBMITTED' | 'PENDING' | 'VERIFIED' | 'REJECTED';

export interface KycStatusData {
  status: KycStatus;
  rejectionReason?: string;
  updatedAt?: string;
  applicantId?: string;
  level?: string;
}

export interface SumSubToken {
  token: string;
  expiresAt: number;
}

export class KycService {
  /**
   * Get the current user's KYC verification status
   */
  static async getStatus(): Promise<KycStatusData> {
    try {
      const token = await getAuthToken();
      const response = await fetch(`${API_URL}/api/v1/kyc/status`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to get KYC status: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return {
        status: data.status || 'NOT_SUBMITTED',
        rejectionReason: data.rejection_reason,
        updatedAt: data.updated_at || data.last_updated,
        applicantId: data.applicant_id,
        level: data.level
      };
    } catch (error) {
      console.error('Error getting KYC status:', error);
      return { status: 'NOT_SUBMITTED' };
    }
  }

  /**
   * Get a SumSub access token for the WebSDK
   */
  static async getSumSubToken(): Promise<SumSubToken> {
    try {
      const token = await getAuthToken();
      const response = await fetch(`${API_URL}/api/v1/kyc/token`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to get SumSub token: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return {
        token: data.token,
        expiresAt: data.expiresAt
      };
    } catch (error) {
      console.error('Error getting SumSub token:', error);
      throw error;
    }
  }

  /**
   * Reset KYC verification - allows user to restart the process
   */
  static async resetVerification(): Promise<boolean> {
    try {
      const token = await getAuthToken();
      const response = await fetch(`${API_URL}/api/v1/kyc/reset`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to reset verification: ${response.status} ${response.statusText}`);
      }

      return true;
    } catch (error) {
      console.error('Error resetting KYC verification:', error);
      return false;
    }
  }

  /**
   * Upload KYC documents manually (alternative to SumSub SDK)
   */
  static async uploadDocuments(
    documentType: 'ID_CARD' | 'PASSPORT' | 'DRIVER_LICENSE',
    documentFront: File,
    documentBack: File | null,
    selfie: File
  ): Promise<{ success: boolean; verificationId: string }> {
    try {
      const token = await getAuthToken();
      
      const formData = new FormData();
      formData.append('documentType', documentType);
      formData.append('documentFront', documentFront);
      if (documentBack) {
        formData.append('documentBack', documentBack);
      }
      formData.append('selfie', selfie);

      const response = await fetch(`${API_URL}/api/v1/kyc/upload`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || `Failed to upload documents: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return {
        success: true,
        verificationId: data.verification_id
      };
    } catch (error) {
      console.error('Error uploading KYC documents:', error);
      throw error;
    }
  }
} 