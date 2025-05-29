import { Registry, collectDefaultMetrics, Gauge, Counter, Histogram } from 'prom-client';

// Content type for Prometheus metrics
export const METRICS_CONTENT_TYPE = 'text/plain; version=0.0.4; charset=utf-8';

// Create a Registry to register metrics
const register = new Registry();

// Add default metrics (CPU, memory, etc.)
collectDefaultMetrics({ register });

// Create custom metrics
export const httpRequestsTotal = new Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'path', 'status'],
  registers: [register],
});

export const httpRequestDurationSeconds = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'HTTP request duration in seconds',
  labelNames: ['method', 'path', 'status'],
  buckets: [0.05, 0.1, 0.5, 1, 2, 5, 10],
  registers: [register],
});

export const tradingTransactionsTotal = new Counter({
  name: 'trading_transactions_total',
  help: 'Total number of trading transactions',
  labelNames: ['type', 'status'],
  registers: [register],
});

export const activeUsersGauge = new Gauge({
  name: 'active_users',
  help: 'Number of currently active users',
  registers: [register],
});

export const kycVerificationQueueGauge = new Gauge({
  name: 'kyc_verification_queue',
  help: 'Number of KYC verifications in queue',
  registers: [register],
});

export const dbConnectionPoolGauge = new Gauge({
  name: 'db_connection_pool',
  help: 'Database connection pool stats',
  labelNames: ['state'],
  registers: [register],
});

export const goldPriceGauge = new Gauge({
  name: 'gold_price',
  help: 'Current gold price in different currencies',
  labelNames: ['currency'],
  registers: [register],
});

// Get all metrics
export async function getMetrics(): Promise<string> {
  return await register.metrics();
}

// Reset all metrics (useful for testing)
export function resetMetrics(): void {
  register.resetMetrics();
}

// ===== Business Metrics =====
// Counter for orders (created, completed, canceled)
export const ordersTotal = new Counter({
  name: 'orders_total',
  help: 'Total number of orders',
  labelNames: ['status', 'type'],
  registers: [register],
});

// Counter for failed operations
export const operationErrorsTotal = new Counter({
  name: 'operation_errors_total',
  help: 'Total number of operation errors',
  labelNames: ['operation', 'error_type'],
  registers: [register],
});

// Counter for background job runs
export const backgroundJobsTotal = new Counter({
  name: 'background_jobs_total',
  help: 'Total number of background jobs run',
  labelNames: ['job_name', 'status'],
  registers: [register],
});

// ===== Custom Business Metrics =====
// Counter for trading volume
export const tradingVolumeCounter = new Counter({
  name: 'trading_volume_grams',
  help: 'Total trading volume in grams',
  labelNames: ['direction'], // 'buy' or 'sell'
  registers: [register],
});

// ===== Audit Log Metrics =====
// Counter for audit log entries
export const auditLogEntriesTotal = new Counter({
  name: 'audit_log_entries_total',
  help: 'Total number of audit log entries',
  labelNames: ['resource_type', 'action'],
  registers: [register],
});

// Counter for audit log verification runs
export const auditLogVerificationsTotal = new Counter({
  name: 'audit_log_verifications_total',
  help: 'Total number of audit log chain verifications',
  labelNames: ['result'], // 'valid' or 'invalid'
  registers: [register],
});

/**
 * Helper to measure HTTP request duration
 */
export function measureRequestDuration(
  method: string,
  path: string,
  status: number,
  startTime: number
): void {
  const duration = (Date.now() - startTime) / 1000; // convert to seconds
  
  httpRequestsTotal.inc({ method, path, status });
  httpRequestDurationSeconds.observe({ method, path, status }, duration);
}

export default register; 