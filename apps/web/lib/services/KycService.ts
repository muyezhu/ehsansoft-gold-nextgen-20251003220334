import { BaseApiService } from '../api/BaseApiService';

export enum KycStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  NOT_STARTED = 'not_started',
  IN_REVIEW = 'in_review',
  ADDITIONAL_INFO_REQUIRED = 'additional_info_required'
}

export interface KycVerificationStatus {
  status: KycStatus;
  lastUpdated: string;
  message?: string;
  requiredDocuments?: string[];
  verificationId?: string;
  canApply: boolean;
}

export interface KycSumsubTokenResponse {
  token: string;
  expiresAt: string;
  userId: string;
}

export interface KycDocumentUpload {
  documentType: string;
  file: File;
  side?: 'front' | 'back';
  country?: string;
}

export class KycService extends BaseApiService {
  /**
   * Get the current KYC verification status for the user
   */
  async getVerificationStatus(): Promise<KycVerificationStatus> {
    try {
      const response = await this.get<KycVerificationStatus>('/kyc/status');
      return response.data;
    } catch (error) {
      console.error('Failed to get KYC status:', error);
      return {
        status: KycStatus.NOT_STARTED,
        lastUpdated: new Date().toISOString(),
        canApply: true
      };
    }
  }

  /**
   * Get a token for the SumSub Web SDK
   */
  async getSumsubToken(): Promise<KycSumsubTokenResponse> {
    const response = await this.get<KycSumsubTokenResponse>('/kyc/sumsub/token');
    return response.data;
  }

  /**
   * Reset a failed or rejected verification so the user can try again
   */
  async resetVerification(): Promise<{ success: boolean }> {
    const response = await this.post<{ success: boolean }>('/kyc/reset', {});
    return response.data;
  }

  /**
   * Start a manual verification process (alternative to SumSub)
   * This is for users who cannot use the SumSub flow
   */
  async startManualVerification(): Promise<{ verificationId: string }> {
    const response = await this.post<{ verificationId: string }>('/kyc/manual/start', {});
    return response.data;
  }

  /**
   * Upload a document for manual verification
   */
  async uploadDocument(
    verificationId: string,
    document: KycDocumentUpload
  ): Promise<{ success: boolean; documentId: string }> {
    // Create form data for file upload
    const formData = new FormData();
    formData.append('file', document.file);
    formData.append('documentType', document.documentType);
    
    if (document.side) {
      formData.append('side', document.side);
    }
    
    if (document.country) {
      formData.append('country', document.country);
    }

    // Need to use fetch directly for FormData
    const url = `${this.baseUrl}/kyc/manual/${verificationId}/upload`;
    const headers = this.createHeaders();
    delete headers['Content-Type']; // Let the browser set the content type with boundary

    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: formData
    });

    return this.handleResponse<{ success: boolean; documentId: string }>(response).then(res => res.data);
  }

  /**
   * Submit the manual verification for review
   */
  async submitManualVerification(verificationId: string): Promise<{ success: boolean }> {
    const response = await this.post<{ success: boolean }>(`/kyc/manual/${verificationId}/submit`, {});
    return response.data;
  }

  /**
   * Get limits based on KYC level
   */
  async getKycLimits(): Promise<{
    dailyLimit: number;
    monthlyLimit: number;
    withdrawalLimit: number;
    kycLevel: number;
  }> {
    const response = await this.get<{
      dailyLimit: number;
      monthlyLimit: number;
      withdrawalLimit: number;
      kycLevel: number;
    }>('/kyc/limits');
    
    return response.data;
  }

  /**
   * Check if KYC verification is required for a given transaction amount
   */
  async isKycRequiredForAmount(amount: number, currency: string): Promise<{
    required: boolean;
    reason?: string;
  }> {
    const response = await this.post<{
      required: boolean;
      reason?: string;
    }>('/kyc/check-requirement', { amount, currency });
    
    return response.data;
  }
} 