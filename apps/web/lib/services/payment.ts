import { BaseApiService } from '@/lib/api/base';

export type PaymentStatus = 'COMPLETED' | 'PENDING' | 'FAILED' | 'CANCELLED' | 'PROCESSING' | 'UNKNOWN';

export interface PaymentMethod {
  id: string;
  name: string;
  description: string;
  logoUrl?: string;
  isActive: boolean;
}

export interface CreatePaymentRequest {
  amount: number;
  description?: string;
  paymentMethod: string;
  returnUrl?: string;
}

export interface PaymentResponse {
  transactionId: string;
  status: PaymentStatus;
  amount: number;
  paymentUrl: string;
  createdAt: string;
}

export interface TransactionStatus {
  transactionId: string;
  status: PaymentStatus;
  amount?: string;
  createdAt?: string;
  updatedAt?: string;
  paymentMethod?: string;
  referenceId?: string;
  errorMessage?: string;
}

export interface TransactionHistoryParams {
  limit?: number;
  offset?: number;
  status?: string;
}

export interface TransactionHistoryResponse {
  transactions: Array<{
    id: string;
    amount: number;
    status: PaymentStatus;
    createdAt: string;
    paymentMethod: string;
    description?: string;
    referenceId?: string;
  }>;
  totalCount: number;
}

/**
 * Service for handling payment-related operations
 */
export class PaymentService extends BaseApiService {
  /**
   * Create a new payment and get redirection URL
   */
  static async createPayment(request: CreatePaymentRequest): Promise<PaymentResponse> {
    return this.post<PaymentResponse>('/api/deposits', request);
  }

  /**
   * Get the status of a payment transaction
   */
  static async getTransactionStatus(transactionId: string): Promise<TransactionStatus> {
    return this.get<TransactionStatus>(`/api/callback/check/${transactionId}`);
  }

  /**
   * Get the user's transaction history
   */
  static async getTransactionHistory(params: TransactionHistoryParams = {}): Promise<TransactionHistoryResponse> {
    const queryParams: Record<string, string> = {};
    
    // Convert params to string values for the query
    if (params.limit !== undefined) queryParams.limit = params.limit.toString();
    if (params.offset !== undefined) queryParams.offset = params.offset.toString();
    if (params.status !== undefined) queryParams.status = params.status;
    
    return this.get<TransactionHistoryResponse>('/api/deposits', queryParams);
  }

  /**
   * Get available payment methods
   */
  static async getPaymentMethods(): Promise<PaymentMethod[]> {
    return this.get<PaymentMethod[]>('/api/payment-methods');
  }
  
  /**
   * Get user-friendly status message based on payment status
   */
  static getStatusMessage(status: PaymentStatus): string {
    switch (status) {
      case 'COMPLETED':
        return 'Payment was successful and your wallet has been credited.';
      case 'PENDING':
        return 'Payment is still being processed. Please check back later.';
      case 'PROCESSING':
        return 'Your payment is currently being processed. This may take a moment.';
      case 'FAILED':
        return 'Payment failed. Please try again or use a different payment method.';
      case 'CANCELLED':
        return 'Payment was cancelled.';
      case 'UNKNOWN':
      default:
        return 'The payment status could not be determined. Please contact support.';
    }
  }

  /**
   * Get status color based on payment status
   */
  static getStatusColor(status: PaymentStatus): string {
    switch (status) {
      case 'COMPLETED':
        return 'text-green-600 bg-green-50';
      case 'PENDING':
      case 'PROCESSING':
        return 'text-amber-600 bg-amber-50';
      case 'FAILED':
      case 'CANCELLED':
        return 'text-red-600 bg-red-50';
      case 'UNKNOWN':
      default:
        return 'text-gray-600 bg-gray-50';
    }
  }
} 