/**
 * Enum representing all possible permissions in the system.
 * Matches the backend PermissionEnum values.
 */
export enum PermissionEnum {
  // User Management
  VIEW_USERS = 'user:read',
  CREATE_USER = 'user:write',
  EDIT_USER = 'user:write',
  DELETE_USER = 'user:delete',
  ADMIN_USERS = 'user:admin',
  
  // Role Management
  VIEW_ROLES = 'role:read',
  CREATE_ROLE = 'role:write',
  EDIT_ROLE = 'role:write',
  DELETE_ROLE = 'role:delete',
  ADMIN_ROLES = 'role:admin',
  
  // Order Management
  VIEW_ORDERS = 'order:read',
  CREATE_ORDER = 'order:write',
  EDIT_ORDER = 'order:write',
  CANCEL_ORDER = 'order:delete',
  ADMIN_ORDERS = 'order:admin',
  
  // Wallet Management
  VIEW_WALLET = 'wallet:read',
  MODIFY_WALLET = 'wallet:write',
  ADMIN_WALLET = 'wallet:admin',
  EXECUTE_WALLET_TXN = 'wallet:execute',
  
  // Transaction Management
  VIEW_TRANSACTIONS = 'transaction:read',
  CREATE_TRANSACTION = 'transaction:write',
  ADMIN_TRANSACTIONS = 'transaction:admin',
  
  // KYC Management
  VIEW_KYC = 'kyc:read',
  EDIT_KYC = 'kyc:write',
  APPROVE_KYC = 'kyc:approve',
  REJECT_KYC = 'kyc:reject',
  ADMIN_KYC = 'kyc:admin',
  
  // Content Management
  VIEW_CONTENT = 'content:read',
  CREATE_CONTENT = 'content:write',
  EDIT_CONTENT = 'content:write',
  DELETE_CONTENT = 'content:delete',
  ADMIN_CONTENT = 'content:admin',
  
  // System Management
  VIEW_SYSTEM = 'system:read',
  MODIFY_SYSTEM = 'system:write',
  ADMIN_SYSTEM = 'system:admin',
  
  // Analytics
  VIEW_ANALYTICS = 'analytics:read',
  ADMIN_ANALYTICS = 'analytics:admin',
  
  // Settings
  VIEW_SETTINGS = 'setting:read',
  MODIFY_SETTINGS = 'setting:write',
  
  // Prices
  VIEW_PRICES = 'price:read',
  MODIFY_PRICES = 'price:write',
  
  // Reports
  VIEW_REPORTS = 'report:read',
  CREATE_REPORTS = 'report:write',
  
  // Audit
  VIEW_AUDIT_LOGS = 'audit:read',
  
  // Risk Management
  VIEW_RISK = 'risk:read',
  APPROVE_RISK = 'risk:approve',
  REJECT_RISK = 'risk:reject',
  ADMIN_RISK = 'risk:admin',
  
  // Notifications
  VIEW_NOTIFICATIONS = 'notification:read',
  SEND_NOTIFICATIONS = 'notification:write'
} 