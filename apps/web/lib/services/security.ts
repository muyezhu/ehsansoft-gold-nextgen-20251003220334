import { getAuthToken } from '@/lib/utils';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export interface TwoFactorStatus {
  enabled: boolean;
  method?: 'APP' | 'SMS';
  verified?: boolean;
  phoneNumber?: string;
}

export interface TwoFactorSetupResponse {
  secret: string;
  qrCode: string;
  backupCodes: string[];
  uri: string;
}

export interface SessionInfo {
  id: string;
  deviceName: string;
  browser: string;
  os: string;
  ipAddress: string;
  lastActive: string;
  isCurrent: boolean;
}

export class SecurityService {
  /**
   * Get two-factor authentication status
   */
  static async getTwoFactorStatus(): Promise<TwoFactorStatus> {
    try {
      const token = await getAuthToken();
      const response = await fetch(`${API_URL}/api/v1/auth/otp/status`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to get 2FA status: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return {
        enabled: data.is_enabled || false,
        method: data.method,
        verified: data.verified,
        phoneNumber: data.phone_number
      };
    } catch (error) {
      console.error('Error getting 2FA status:', error);
      return { enabled: false };
    }
  }

  /**
   * Set up two-factor authentication
   */
  static async setupTwoFactor(method: 'APP' | 'SMS', phoneNumber?: string): Promise<TwoFactorSetupResponse> {
    try {
      const token = await getAuthToken();
      const endpoint = method === 'APP' 
        ? `${API_URL}/api/v1/auth/otp/setup`
        : `${API_URL}/api/v1/auth/otp/setup-sms`;
        
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          method,
          phoneNumber
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || `Failed to setup 2FA: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return {
        secret: data.secret,
        qrCode: data.qr_code || data.qrcode,
        backupCodes: data.backup_codes || [],
        uri: data.provisioning_uri || ''
      };
    } catch (error) {
      console.error('Error setting up 2FA:', error);
      throw error;
    }
  }

  /**
   * Verify two-factor authentication setup
   */
  static async verifyTwoFactorSetup(code: string): Promise<boolean> {
    try {
      const token = await getAuthToken();
      const response = await fetch(`${API_URL}/api/v1/auth/otp/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ token: code })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || `Failed to verify 2FA: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return data.success;
    } catch (error) {
      console.error('Error verifying 2FA setup:', error);
      return false;
    }
  }

  /**
   * Disable two-factor authentication
   */
  static async disableTwoFactor(code: string): Promise<boolean> {
    try {
      const token = await getAuthToken();
      const response = await fetch(`${API_URL}/api/v1/auth/otp/disable`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ token: code })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || `Failed to disable 2FA: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return data.success;
    } catch (error) {
      console.error('Error disabling 2FA:', error);
      return false;
    }
  }

  /**
   * Validate login with two-factor authentication
   */
  static async validateTwoFactorLogin(code: string): Promise<boolean> {
    try {
      const token = await getAuthToken();
      const response = await fetch(`${API_URL}/api/v1/auth/otp/validate-login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ token: code })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || `Failed to validate 2FA login: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return data.success;
    } catch (error) {
      console.error('Error validating 2FA login:', error);
      return false;
    }
  }

  /**
   * Get user's active sessions
   */
  static async getActiveSessions(): Promise<SessionInfo[]> {
    try {
      const token = await getAuthToken();
      const response = await fetch(`${API_URL}/api/v1/profile/sessions`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to get sessions: ${response.status} ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error getting active sessions:', error);
      return [];
    }
  }

  /**
   * Revoke a specific session
   */
  static async revokeSession(sessionId: string): Promise<boolean> {
    try {
      const token = await getAuthToken();
      const response = await fetch(`${API_URL}/api/v1/profile/sessions/${sessionId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to revoke session: ${response.status} ${response.statusText}`);
      }

      return true;
    } catch (error) {
      console.error('Error revoking session:', error);
      return false;
    }
  }

  /**
   * Revoke all sessions except the current one
   */
  static async revokeAllSessions(): Promise<boolean> {
    try {
      const token = await getAuthToken();
      const response = await fetch(`${API_URL}/api/v1/profile/sessions`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to revoke all sessions: ${response.status} ${response.statusText}`);
      }

      return true;
    } catch (error) {
      console.error('Error revoking all sessions:', error);
      return false;
    }
  }

  /**
   * Change user password
   */
  static async changePassword(currentPassword: string, newPassword: string): Promise<boolean> {
    try {
      const token = await getAuthToken();
      const response = await fetch(`${API_URL}/api/v1/profile/password`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || `Failed to change password: ${response.status} ${response.statusText}`);
      }

      return true;
    } catch (error) {
      console.error('Error changing password:', error);
      throw error;
    }
  }
} 