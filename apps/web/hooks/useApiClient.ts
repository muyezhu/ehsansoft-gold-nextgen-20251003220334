"use client";

import { useCallback } from 'react';
import { useSession } from 'next-auth/react';

// Type definitions
// Represents an individual wallet for a specific currency
export interface WalletItem {
  id: string; // Wallet ID (could be specific to currency, e.g., "user123-IRT")
  user_id?: string; // User ID, might be redundant if data is already user-scoped
  currency: string; // e.g., "IRT", "XAU", "USD"
  balance: number; // The balance for this specific currency
  is_active: boolean;
  created_at?: string; // ISO date string
  updated_at?: string; // ISO date string
}

// Represents the API response from the backend's /wallet endpoint
export interface WalletsApiResponse {
  wallets: WalletItem[];       // A list of individual currency wallets
  total_balance_usd: number; // Total portfolio value in a reference currency (e.g., USD)
}

// Existing Wallet type might be deprecated or used for other specific contexts if it was a summary.
// For now, we'll focus on WalletItem and WalletsApiResponse for the getWallet function.
// If other parts of the app use the old 'Wallet' type, they might need updating later.
// For this subtask, the widgets will be updated to use WalletItem/WalletsApiResponse.
export type OldWalletType = { // Renaming old one for clarity during refactor if needed elsewhere
  id: string;
  user_id: string;
  cash_balance: number; // Typically IRT
  gold_balance: number; // Typically XAU in grams
  created_at: string;
  updated_at: string;
  currency?: string; // This was ambiguous if it was a single summary wallet
};


export type Transaction = {
  id: string;
  user_id: string;
  type: 'buy' | 'sell' | 'deposit' | 'withdraw' | 'transfer'; // Added 'transfer' as common type
  amount: number;
  asset?: string; // e.g., 'XAU', 'IRT'
  price_per_unit?: number; // For buy/sell of assets like gold
  description?: string;
  status: 'pending' | 'completed' | 'failed' | 'cancelled'; // Added 'cancelled'
  created_at: string;
  // Additional fields that might come from a more detailed transaction API
  currency?: string;
  related_order_id?: string;
  fee?: number;
};

// Response structure for getTransactions from FastAPI
export interface TransactionListResponse {
  transactions: Transaction[];
  total_count: number;
  current_page: number;
  page_size: number;
  total_pages: number;
}

// Specific API Response types for Deposit and Withdrawal
export interface DepositApiResponse {
  transaction_id: string;
  amount: number;
  status: string;
  payment_url: string;
  created_at: string;
  description?: string;
}

export interface WithdrawalBankDetails {
  bank_account_id?: number;
  account_number?: string;
  account_holder?: string;
  bank_name?: string;
}

export interface WithdrawalApiResponse {
  transaction_id: string;
  amount: number;
  fee: number;
  net_amount: number;
  status: string;
  estimated_completion_time?: string;
  created_at: string;
  description?: string;
}

// Interface for historical price data points
export interface HistoricalPricePoint {
  date: string; // ISO string date
  value: number; // Price value
}

// Interface for Notifications
export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'error' | string; // Allow other string types too
  date: string; // ISO date string
  isRead: boolean;
  data?: Record<string, any>;
  priority?: string;
}

// Interface for KYC Status Response
export interface KycStatusResponse {
  status: 'NOT_SUBMITTED' | 'PENDING' | 'VERIFIED' | 'REJECTED' | 'INIT' | 'PROCESSING' | string;
  rejection_reason?: string | null;
  last_updated?: string | null; // ISO Date string
  level_name?: string | null;
}

// Interface for KYC Submission Response
export interface KycSubmissionResponse {
  success: boolean;
  message?: string;
  kycStatus?: KycStatusResponse; // Updated status after submission
}

// Admin KYC Types
export interface AdminKycRequestListItem {
  kyc_id: string;
  user_id: number;
  full_name?: string | null;
  email?: string | null;
  status: string;
  submitted_at: string; // ISO datetime string
  level_name?: string | null;
}

export interface AdminPendingKycListResponse {
  pending_requests: AdminKycRequestListItem[];
  total_count: number;
  current_page: number;
  page_size: number;
  total_pages: number;
}

export interface AdminKycDetail {
  kyc_id: string;
  user_id: number;
  user_full_name?: string | null;
  user_email?: string | null;
  status: string;
  level_name?: string | null;
  rejection_reason?: string | null;
  document_front_path?: string | null;
  document_back_path?: string | null;
  selfie_path?: string | null;
  metadata?: Record<string, any> | null;
  created_at: string; // ISO datetime string
  updated_at: string; // ISO datetime string
}

export interface AdminKycUpdatePayload {
  status: 'VERIFIED' | 'REJECTED'; // Specific string literals for status
  rejection_reason?: string;
  admin_notes?: string;
}


// Define a generic API response structure for errors
export interface ApiErrorResponse {
  message: string;
  details?: any;
}

const API_BASE_URL = '/api/proxy'; // Assuming Next.js API routes are prefixed with /api/proxy

export function useApiClient() {
  const { data: session, status } = useSession();

  const authenticatedFetch = useCallback(async <T>(
    url: string,
    options: RequestInit = {},
    isFormData: boolean = false // Flag to indicate if body is FormData
  ): Promise<T> => {
    if (status !== 'authenticated' || !session?.accessToken) {
      throw new Error('Not authenticated');
    }

    const headers: HeadersInit = {
      ...options.headers,
      'Authorization': `Bearer ${session.accessToken}`,
    };

    // Do NOT set Content-Type for FormData, browser does it with boundary
    if (!isFormData) {
      headers['Content-Type'] = 'application/json';
    }

    // If body is not FormData and options.body is an object, stringify it
    let body = options.body;
    if (options.body && typeof options.body === 'object' && !isFormData) {
        body = JSON.stringify(options.body);
    }


    const response = await fetch(url, { ...options, headers, body });

    if (!response.ok) {
      let errorData: ApiErrorResponse;
      try {
        errorData = await response.json();
      } catch (e) {
        errorData = { message: `HTTP error ${response.status}: ${response.statusText}` };
      }
      console.error(`API Error (${url}):`, errorData);
      throw new Error(errorData.message || 'An API error occurred');
    }

    // Handle cases where response might be empty (e.g., 204 No Content for some POST/DELETE)
    if (response.status === 204) {
        return null as T; // Or an appropriate empty state
    }
    return response.json() as Promise<T>;
  }, [session, status]);

  const getWallet = useCallback(async (): Promise<WalletsApiResponse | null> => {
    try {
      // Expecting the backend to return the WalletsApiResponse structure
      return await authenticatedFetch<WalletsApiResponse>(`${API_BASE_URL}/wallet`);
    } catch (error) {
      console.error('Error in getWallet:', error);
      return null;
    }
  }, [authenticatedFetch]);

  const getCurrentGoldPrice = useCallback(async (): Promise<{ price: number; currency: string; } | null> => {
    // Assuming price comes with currency, e.g. { price: 2500000, currency: 'IRT' }
    try {
      return await authenticatedFetch<{ price: number; currency: string; }>(`${API_BASE_URL}/prices/gold/current`);
    } catch (error) {
      console.error('Error in getCurrentGoldPrice:', error);
      return null;
    }
  }, [authenticatedFetch]);

  const getTransactions = useCallback(async (options?: {
    type?: string;
    limit?: number;
    offset?: number;
    asset?: string; // e.g., XAU, IRT
    status?: string; // e.g., completed, pending
  }): Promise<Transaction[] | null> => { // Return type remains Transaction[] | null, but we extract from response
    try {
      const queryParams = new URLSearchParams();
      if (options?.limit) queryParams.append('limit', String(options.limit));
      if (options?.offset) queryParams.append('offset', String(options.offset));
      if (options?.type) queryParams.append('type', options.type);
      if (options?.asset) queryParams.append('asset', options.asset);
      if (options?.status) queryParams.append('status', options.status);

      const queryString = queryParams.toString();
      // Expect TransactionListResponse from the API
      const result = await authenticatedFetch<TransactionListResponse>(`${API_BASE_URL}/transactions${queryString ? `?${queryString}` : ''}`);
      return result ? result.transactions : null; // Extract the transactions array
    } catch (error) {
      console.error('Error in getTransactions:', error);
      return null;
    }
  }, [authenticatedFetch]);

  const buyGold = useCallback(async (amount: number, price_per_unit: number): Promise<{ success: boolean; transaction?: Transaction; error?: string }> => {
    try {
      const payload = { asset: 'XAU', quantity: amount, price_per_unit };
      const result = await authenticatedFetch<Transaction>(`${API_BASE_URL}/orders/buy`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return { success: true, transaction: result };
    } catch (error: any) {
      console.error('Error in buyGold:', error);
      return { success: false, error: error.message || 'An unexpected error occurred' };
    }
  }, [authenticatedFetch]);

  const sellGold = useCallback(async (amount: number, price_per_unit: number): Promise<{ success: boolean; transaction?: Transaction; error?: string }> => {
    try {
      const payload = { asset: 'XAU', quantity: amount, price_per_unit };
      const result = await authenticatedFetch<Transaction>(`${API_BASE_URL}/orders/sell`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return { success: true, transaction: result };
    } catch (error: any) {
      console.error('Error in sellGold:', error);
      return { success: false, error: error.message || 'An unexpected error occurred' };
    }
  }, [authenticatedFetch]);

  const depositCash = useCallback(async (amount: number, description?: string): Promise<DepositApiResponse | null> => {
    try {
      const payload = { amount, description }; // Currency is implicit IRT on backend
      // Note: The proxy route is /api/proxy/wallet/deposit, which should map to /deposits in FastAPI
      const result = await authenticatedFetch<DepositApiResponse>(`${API_BASE_URL}/wallet/deposit`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return result;
    } catch (error: any) {
      console.error('Error in depositCash:', error);
      // error.message is already part of the error thrown by authenticatedFetch
      // Return null or let the error propagate if preferred by calling components
      return null;
    }
  }, [authenticatedFetch]);

  const withdrawCash = useCallback(async (
    amount: number,
    bankDetails: WithdrawalBankDetails,
    mfaCode: string,
    description?: string
  ): Promise<WithdrawalApiResponse | null> => {
    try {
      const payload: any = { amount, mfa_code: mfaCode, description };

      if (bankDetails.bank_account_id) {
        payload.bank_account_id = bankDetails.bank_account_id;
      } else if (bankDetails.account_number && bankDetails.account_holder && bankDetails.bank_name) {
        payload.bank_account = {
          account_number: bankDetails.account_number,
          account_holder: bankDetails.account_holder,
          bank_name: bankDetails.bank_name,
        };
      } else {
        console.error("Insufficient bank details for withdrawal. Provide bank_account_id or full bank_account object (account_number, account_holder, bank_name).");
        // This error should ideally be caught and displayed to the user by the calling component.
        throw new Error("Insufficient bank details for withdrawal.");
      }
      // Note: The proxy route is /api/proxy/wallet/withdraw, which should map to /withdrawals in FastAPI
      const result = await authenticatedFetch<WithdrawalApiResponse>(`${API_BASE_URL}/wallet/withdraw`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return result;
    } catch (error: any) {
      console.error('Error in withdrawCash:', error);
      return null;
    }
  }, [authenticatedFetch]);

  const getHistoricalGoldPrices = useCallback(async (timeframe: string): Promise<HistoricalPricePoint[] | null> => {
    try {
      return await authenticatedFetch<HistoricalPricePoint[]>(`${API_BASE_URL}/prices/gold/historical?timeframe=${timeframe}`);
    } catch (error) {
      console.error(`Error in getHistoricalGoldPrices (timeframe: ${timeframe}):`, error);
      return null;
    }
  }, [authenticatedFetch]);

  const getNotifications = useCallback(async (options?: { limit?: number; offset?: number; unreadOnly?: boolean }): Promise<Notification[] | null> => {
    try {
      const params = new URLSearchParams();
      if (options?.limit) params.append('limit', String(options.limit));
      if (options?.offset) params.append('offset', String(options.offset));
      if (options?.unreadOnly) params.append('read', 'false'); // Assuming API uses 'read=false' for unread

      const queryString = params.toString();
      return await authenticatedFetch<Notification[]>(`${API_BASE_URL}/notifications${queryString ? `?${queryString}` : ''}`);
    } catch (error) {
      console.error('Error in getNotifications:', error);
      return null;
    }
  }, [authenticatedFetch]);

  const markNotificationAsRead = useCallback(async (notificationId: string): Promise<{ success: boolean } | null> => {
    try {
      // Using POST as it changes the state of the notification
      // Expecting a minimal success response, or specific data if API provides it
      await authenticatedFetch<any>(`${API_BASE_URL}/notifications/${notificationId}/read`, { method: 'POST' });
      return { success: true };
    } catch (error) {
      console.error(`Error in markNotificationAsRead (id: ${notificationId}):`, error);
      return null;
    }
  }, [authenticatedFetch]);

  const markAllNotificationsAsRead = useCallback(async (): Promise<{ success: boolean } | null> => {
    try {
      // Using POST as it changes the state of multiple notifications
      await authenticatedFetch<any>(`${API_BASE_URL}/notifications/mark-all-read`, { method: 'POST' });
      return { success: true };
    } catch (error) {
      console.error('Error in markAllNotificationsAsRead:', error);
      return null;
    }
  }, [authenticatedFetch]);

  const getKycStatus = useCallback(async (): Promise<KycStatusResponse | null> => {
    try {
      return await authenticatedFetch<KycStatusResponse>(`${API_BASE_URL}/kyc/status`);
    } catch (error) {
      console.error('Error in getKycStatus:', error);
      return null;
    }
  }, [authenticatedFetch]);

  const submitKycDocuments = useCallback(async (formData: FormData): Promise<KycSubmissionResponse | null> => {
    try {
      // Pass true for isFormData to prevent setting Content-Type to application/json
      return await authenticatedFetch<KycSubmissionResponse>(
        `${API_BASE_URL}/kyc/submit`,
        {
          method: 'POST',
          body: formData,
        },
        true // Indicate that the body is FormData
      );
    } catch (error) {
      console.error('Error in submitKycDocuments:', error);
      // The error from authenticatedFetch might already be structured, if not, wrap it
      if (error instanceof Error) {
        throw error; // Re-throw if already an Error object
      }
      throw new Error("KYC document submission failed."); // Generic fallback
    }
  }, [authenticatedFetch]);

  const getAdminPendingKycRequests = useCallback(async (page: number, pageSize: number): Promise<AdminPendingKycListResponse | null> => {
    try {
      const params = new URLSearchParams({ page: String(page), page_size: String(pageSize) });
      return await authenticatedFetch<AdminPendingKycListResponse>(`${API_BASE_URL}/admin/kyc/pending?${params.toString()}`);
    } catch (error) {
      console.error('Error in getAdminPendingKycRequests:', error);
      return null;
    }
  }, [authenticatedFetch]);

  const getAdminKycRequestDetails = useCallback(async (kycId: string): Promise<AdminKycDetail | null> => {
    try {
      return await authenticatedFetch<AdminKycDetail>(`${API_BASE_URL}/admin/kyc/${kycId}`);
    } catch (error) {
      console.error(`Error in getAdminKycRequestDetails (id: ${kycId}):`, error);
      return null;
    }
  }, [authenticatedFetch]);

  const updateAdminKycStatus = useCallback(async (kycId: string, payload: AdminKycUpdatePayload): Promise<AdminKycDetail | null> => {
    try {
      return await authenticatedFetch<AdminKycDetail>(
        `${API_BASE_URL}/admin/kyc/${kycId}`,
        {
          method: 'PATCH',
          body: JSON.stringify(payload), // Ensure body is stringified by authenticatedFetch or here
        }
      );
    } catch (error) {
      console.error(`Error in updateAdminKycStatus (id: ${kycId}):`, error);
      // Re-throw to allow components to catch and display specific messages
      if (error instanceof Error) throw error;
      throw new Error("Failed to update KYC status.");
    }
  }, [authenticatedFetch]);

  return {
    // supabase, // Removed
    getWallet,
    getCurrentGoldPrice,
    getTransactions,
    getHistoricalGoldPrices,
    getNotifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    getKycStatus,
    submitKycDocuments,
    getAdminPendingKycRequests, // Added
    getAdminKycRequestDetails,  // Added
    updateAdminKycStatus,       // Added
    buyGold,
    sellGold,
    depositCash,
    withdrawCash,
    isAuthenticated: status === 'authenticated',
    isLoadingSession: status === 'loading',
  };
}