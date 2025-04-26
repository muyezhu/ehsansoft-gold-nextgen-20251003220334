import { collectDefaultMetrics, Registry, Counter, Gauge, Histogram } from 'prom-client';

// Create a registry to store metrics
export const register = new Registry();

// Add default metrics (Node.js metrics like CPU, memory usage, etc.)
collectDefaultMetrics({ prefix: 'melligold_' });

// HTTP request counter
export const httpRequestsTotal = new Counter({
  name: 'melligold_http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'path', 'status']
});

// HTTP request duration
export const httpRequestDurationSeconds = new Histogram({
  name: 'melligold_http_request_duration_seconds',
  help: 'HTTP request duration in seconds',
  labelNames: ['method', 'path', 'status'],
  buckets: [0.05, 0.1, 0.5, 1, 2, 5, 10] // in seconds
});

// API endpoint usage
export const apiEndpointsTotal = new Counter({
  name: 'melligold_api_endpoints_total',
  help: 'API endpoints usage count',
  labelNames: ['endpoint']
});

// Business metrics
export const userSignupsTotal = new Counter({
  name: 'melligold_user_signups_total',
  help: 'Total number of user signups'
});

export const ordersTotal = new Counter({
  name: 'melligold_orders_total',
  help: 'Total number of orders',
  labelNames: ['status']
});

export const tradingVolume = new Counter({
  name: 'melligold_trading_volume_grams',
  help: 'Total gold trading volume in grams',
  labelNames: ['operation'] // 'buy' or 'sell'
});

export const kycVerificationsTotal = new Counter({
  name: 'melligold_kyc_verifications_total',
  help: 'Total number of KYC verification attempts',
  labelNames: ['status'] // 'pending', 'approved', 'rejected'
});

// Database connection pool gauge
export const dbConnectionPoolGauge = new Gauge({
  name: 'db_connection_pool_size',
  help: 'Current size of the database connection pool',
  registers: [register]
});

// Orders metrics
export const ordersCreatedTotal = new Counter({
  name: 'orders_created_total',
  help: 'Total number of orders created',
  registers: [register]
});

// User metrics
export const activeUsersGauge = new Gauge({
  name: 'active_users',
  help: 'Number of active users in the last 24 hours',
  registers: [register]
});

// KYC verification queue
export const kycVerificationQueueGauge = new Gauge({
  name: 'kyc_verification_queue',
  help: 'Number of pending KYC verifications',
  registers: [register]
});

// Error rate counter
export const errorRateCounter = new Counter({
  name: 'error_rate',
  help: 'Number of errors occurred',
  labelNames: ['type', 'code'],
  registers: [register]
});

// Function to get all metrics in Prometheus format
export async function getMetrics() {
  return await register.metrics();
} 