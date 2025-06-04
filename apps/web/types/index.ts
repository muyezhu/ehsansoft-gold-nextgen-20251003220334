/**
 * Common TypeScript interfaces for the MelliGold platform
 */

/**
 * User interface
 */
export interface User {
  id: string;
  email: string;
  name?: string;
  avatar_url?: string;
  created_at: string;
  updated_at: string;
}

/**
 * Auth token interface
 */
export interface AuthToken {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token?: string;
}

/**
 * Bank card interface
 */
export interface BankCard {
  id: string;
  user_id: string;
  card_number: string;
  bank_name: string;
  card_holder: string;
  sheba?: string | null;
  is_default: boolean;
  created_at: string;
}

/**
 * Gold wallet interface
 */
export interface GoldWallet {
  id: string;
  user_id: string;
  balance: number; // In grams
  created_at: string;
  updated_at: string;
}

/**
 * Transaction interface
 */
export interface Transaction {
  id: string;
  user_id: string;
  type: 'buy' | 'sell' | 'deposit' | 'withdraw' | 'transfer';
  status: 'pending' | 'completed' | 'failed' | 'cancelled';
  amount: number; // In Tomans or grams depending on type
  weight?: number; // In grams (for gold transactions)
  price?: number; // Price per gram (for gold transactions)
  description?: string;
  reference_id?: string;
  created_at: string;
  updated_at: string;
}

/**
 * Gold price interface
 */
export interface GoldPrice {
  id: string;
  buy_price: number; // In Tomans per gram
  sell_price: number; // In Tomans per gram
  date: string;
  source: string;
}

/**
 * Automatic order interface
 */
export interface AutomaticOrder {
  id: string;
  user_id: string;
  type: 'buy' | 'sell';
  trigger_type: 'price' | 'schedule';
  trigger_price?: number; // For price-based triggers
  trigger_datetime?: string; // For schedule-based triggers
  amount: number; // In Tomans
  weight?: number; // In grams (calculated based on price)
  status: 'active' | 'triggered' | 'completed' | 'cancelled' | 'failed';
  created_at: string;
  updated_at: string;
  transaction_id?: string; // Reference to the transaction when completed
}

/**
 * User profile interface
 */
export interface UserProfile {
  id: string;
  user_id: string;
  first_name?: string;
  last_name?: string;
  phone_number?: string;
  national_id?: string;
  is_verified: boolean;
  verification_status: 'pending' | 'verified' | 'rejected' | 'not_submitted';
  address?: string;
  city?: string;
  province?: string;
  postal_code?: string;
  created_at: string;
  updated_at: string;
}

/**
 * MFA settings interface
 */
export interface MFASettings {
  enabled: boolean;
  method: 'app' | 'sms' | 'email';
  phone_number?: string;
  email?: string;
  last_updated: string;
}

/**
 * API error response
 */
export interface ApiError {
  status: number;
  message: string;
  detail?: string;
  errors?: Record<string, string[]>;
}

export * from './notification-unified';
