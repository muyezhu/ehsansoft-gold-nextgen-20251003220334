import { BaseApiService } from '../api/BaseApiService';

export interface TwoFactorSetupResponse {
  provisioning_uri: string;
  secret: string;
  backup_codes: string[];
}

export interface TwoFactorStatusResponse {
  enabled: boolean;
  setup_required: boolean;
}

export interface VerifyTwoFactorRequest {
  code: string;
}

export interface VerifyTwoFactorResponse {
  success: boolean;
  message?: string;
}

export class SecurityService extends BaseApiService {
  /**
   * Get the current 2FA status for the user
   */
  async getTwoFactorStatus(): Promise<TwoFactorStatusResponse> {
    try {
      const response = await this.get<TwoFactorStatusResponse>('/security/2fa/status');
      return response.data;
    } catch (error) {
      console.error('Failed to get 2FA status:', error);
      return {
        enabled: false,
        setup_required: false
      };
    }
  }

  /**
   * Begin the setup process for 2FA
   * Returns the QR code provisioning URI and backup codes
   */
  async setupTwoFactor(): Promise<TwoFactorSetupResponse> {
    const response = await this.post<TwoFactorSetupResponse>('/security/2fa/setup', {});
    return response.data;
  }

  /**
   * Verify a 2FA code during setup
   */
  async verifyTwoFactorSetup(code: string): Promise<VerifyTwoFactorResponse> {
    const response = await this.post<VerifyTwoFactorResponse>('/security/2fa/verify-setup', { code });
    return response.data;
  }

  /**
   * Verify a 2FA code during login or for a sensitive action
   */
  async verifyTwoFactorCode(code: string): Promise<VerifyTwoFactorResponse> {
    const response = await this.post<VerifyTwoFactorResponse>('/security/2fa/verify', { code });
    return response.data;
  }

  /**
   * Disable 2FA for the current user
   * Requires the current password for security
   */
  async disableTwoFactor(password: string, code: string): Promise<VerifyTwoFactorResponse> {
    const response = await this.post<VerifyTwoFactorResponse>('/security/2fa/disable', { 
      password,
      code
    });
    return response.data;
  }

  /**
   * Generate new backup codes (invalidates old ones)
   * Requires 2FA verification
   */
  async generateNewBackupCodes(code: string): Promise<string[]> {
    const response = await this.post<{ backup_codes: string[] }>('/security/2fa/backup-codes', { code });
    return response.data.backup_codes;
  }

  /**
   * Verify a backup code (used when unable to access authenticator app)
   */
  async verifyBackupCode(backupCode: string): Promise<VerifyTwoFactorResponse> {
    const response = await this.post<VerifyTwoFactorResponse>('/security/2fa/verify-backup', { code: backupCode });
    return response.data;
  }

  /**
   * Get recent security activity (login attempts, password changes, etc.)
   */
  async getSecurityActivity(): Promise<any[]> {
    const response = await this.get<any[]>('/security/activity');
    return response.data;
  }

  /**
   * Generate a security audit report
   */
  async generateSecurityAuditReport(): Promise<any> {
    const response = await this.get<any>('/security/audit-report');
    return response.data;
  }
} 