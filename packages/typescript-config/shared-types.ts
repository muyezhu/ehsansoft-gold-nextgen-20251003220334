/**
 * Shared types for MelliGold NextGen application
 * 
 * This file contains TypeScript types that are shared between frontend and backend.
 * These types are based on the FastAPI models and are used for consistent type checking
 * across the application.
 */

/**
 * User related types
 */
export type UserRole = 'admin' | 'user' | 'moderator' | 'support';

export type UserStatus = 'active' | 'pending' | 'suspended' | 'inactive';

export interface User {
  id: string;
  email: string;
  username?: string;
  firstName?: string;
  lastName?: string;
  status: UserStatus;
  roles: UserRole[];
  createdAt: string;
  updatedAt: string;
  phoneNumber?: string;
  emailVerified: boolean;
  phoneVerified: boolean;
  twoFactorEnabled: boolean;
  lastLoginAt?: string;
}

export interface UserCreate {
  email: string;
  username?: string;
  password: string;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
}

export interface UserUpdate {
  firstName?: string;
  lastName?: string;
  email?: string;
  phoneNumber?: string;
  username?: string;
}

export interface UserProfile {
  user: User;
  preferences: UserPreferences;
  additionalInfo: UserAdditionalInfo;
}

export interface UserPreferences {
  language: string;
  theme: string;
  notifications: {
    email: boolean;
    sms: boolean;
    push: boolean;
  };
  currency: string;
  timezone: string;
}

export interface UserAdditionalInfo {
  address?: {
    street?: string;
    city?: string;
    state?: string;
    country?: string;
    postalCode?: string;
  };
  birthDate?: string;
  nationalId?: string;
  kyc: {
    status: KycStatus;
    level: number;
    verifiedAt?: string;
    rejectionReason?: string;
  };
}

export type KycStatus = 'unverified' | 'pending' | 'verified' | 'rejected';

/**
 * Order related types
 */
export type OrderType = 'buy' | 'sell';

export type OrderStatus = 'pending' | 'processing' | 'completed' | 'cancelled' | 'failed' | 'rejected';

export interface Order {
  id: string;
  userId: string;
  type: OrderType;
  status: OrderStatus;
  amount: number;
  price: number;
  total: number;
  fee: number;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  cancelledAt?: string;
  currencyPair: string;
  rejectionReason?: string;
  notes?: string;
  ipAddress?: string;
  metadata?: Record<string, any>;
}

export interface OrderCreate {
  type: OrderType;
  amount: number;
  price?: number;
  currencyPair: string;
  notes?: string;
}

export interface OrderUpdate {
  status: OrderStatus;
  rejectionReason?: string;
  notes?: string;
}

export interface OrderFilterOptions {
  status?: OrderStatus;
  type?: OrderType;
  startDate?: string;
  endDate?: string;
  minAmount?: number;
  maxAmount?: number;
  userId?: string;
  currencyPair?: string;
}

/**
 * Transaction related types
 */
export type TransactionType = 
  | 'deposit'
  | 'withdrawal'
  | 'transfer'
  | 'fee'
  | 'refund'
  | 'adjustment'
  | 'buy'
  | 'sell';

export type TransactionStatus = 
  | 'pending'
  | 'completed'
  | 'cancelled'
  | 'failed'
  | 'processing'
  | 'rejected';

export type TransactionDirection = 'incoming' | 'outgoing';

export interface Transaction {
  id: string;
  userId: string;
  type: TransactionType;
  status: TransactionStatus;
  amount: number;
  fee: number;
  direction: TransactionDirection;
  currency: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  reference?: string;
  orderId?: string;
  walletId: string;
  description?: string;
  metadata?: Record<string, any>;
}

export interface TransactionCreate {
  type: TransactionType;
  amount: number;
  currency: string;
  direction: TransactionDirection;
  reference?: string;
  orderId?: string;
  description?: string;
}

export interface TransactionUpdate {
  status: TransactionStatus;
  completedAt?: string;
  description?: string;
}

export interface TransactionFilterOptions {
  status?: TransactionStatus;
  type?: TransactionType;
  startDate?: string;
  endDate?: string;
  minAmount?: number;
  maxAmount?: number;
  userId?: string;
  currency?: string;
  direction?: TransactionDirection;
}

/**
 * Wallet related types
 */
export interface Wallet {
  id: string;
  userId: string;
  balance: number;
  currency: string;
  createdAt: string;
  updatedAt: string;
  name?: string;
  description?: string;
  isDefault: boolean;
  status: 'active' | 'frozen' | 'closed';
}

export interface WalletCreate {
  currency: string;
  name?: string;
  description?: string;
}

export interface WalletUpdate {
  name?: string;
  description?: string;
  status?: 'active' | 'frozen' | 'closed';
}

/**
 * Response types for API endpoints
 */
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  data: T;
  success: boolean;
  message?: string;
  timestamp: string;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, any>;
  };
  timestamp: string;
}

/**
 * Common enums
 */
export enum Currency {
  USD = 'USD',
  EUR = 'EUR',
  GBP = 'GBP',
  IRT = 'IRT', // Iranian Toman
  XAU = 'XAU', // Gold
}

export enum Language {
  EN = 'en',
  FA = 'fa',
}

export enum Theme {
  LIGHT = 'light',
  DARK = 'dark',
  SYSTEM = 'system',
} 