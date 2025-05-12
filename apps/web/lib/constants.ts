// API base URL for backend services
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001/api';

// Other common constants
export const APP_NAME = 'MelliGold';

// Authentication constants
export const AUTH_COOKIE_NAME = 'auth_session';
export const AUTH_REDIRECT_URI = '/dashboard';

// Price update interval in milliseconds
export const PRICE_UPDATE_INTERVAL = 10000; // 10 seconds

// Gold price constants (for mock data)
export const MOCK_GOLD_PRICE = {
  buy: 37500000, // 3,750,000 Toman per gram
  sell: 37000000, // 3,700,000 Toman per gram
};

// Transaction types
export const TRANSACTION_TYPES = {
  BUY: 'buy',
  SELL: 'sell',
  DEPOSIT: 'deposit',
  WITHDRAW: 'withdraw',
}; 