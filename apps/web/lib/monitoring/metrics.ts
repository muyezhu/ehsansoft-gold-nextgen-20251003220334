/**
 * Application metrics for monitoring
 * 
 * This module provides utilities to track and report metrics from the Next.js application.
 * These metrics are exposed via an API endpoint and collected by Prometheus.
 */

// Simple in-memory metrics store (in production, consider using Redis or similar)
class MetricsStore {
  private metrics: Record<string, any> = {
    counters: {},
    gauges: {},
    histograms: {},
  };

  // Increment a counter
  incrementCounter(name: string, value: number = 1, labels: Record<string, string> = {}) {
    const key = this.formatKey(name, labels);
    if (!this.metrics.counters[key]) {
      this.metrics.counters[key] = { 
        value: 0, 
        name, 
        labels,
        help: `Counter for ${name}`
      };
    }
    this.metrics.counters[key].value += value;
    return this.metrics.counters[key].value;
  }

  // Set a gauge value
  setGauge(name: string, value: number, labels: Record<string, string> = {}) {
    const key = this.formatKey(name, labels);
    this.metrics.gauges[key] = { 
      value, 
      name, 
      labels,
      help: `Gauge for ${name}`
    };
    return value;
  }

  // Record a histogram value
  recordHistogram(name: string, value: number, labels: Record<string, string> = {}) {
    const key = this.formatKey(name, labels);
    if (!this.metrics.histograms[key]) {
      this.metrics.histograms[key] = { 
        values: [], 
        sum: 0, 
        count: 0, 
        name, 
        labels,
        help: `Histogram for ${name}`
      };
    }
    this.metrics.histograms[key].values.push(value);
    this.metrics.histograms[key].sum += value;
    this.metrics.histograms[key].count += 1;
    return this.metrics.histograms[key];
  }

  // Get all metrics in Prometheus format
  getMetrics(): string {
    let output = '';

    // Add counters
    Object.values(this.metrics.counters).forEach((metric: any) => {
      output += `# HELP ${metric.name}_total ${metric.help}\n`;
      output += `# TYPE ${metric.name}_total counter\n`;
      const labelStr = this.formatLabels(metric.labels);
      output += `${metric.name}_total${labelStr} ${metric.value}\n`;
    });

    // Add gauges
    Object.values(this.metrics.gauges).forEach((metric: any) => {
      output += `# HELP ${metric.name} ${metric.help}\n`;
      output += `# TYPE ${metric.name} gauge\n`;
      const labelStr = this.formatLabels(metric.labels);
      output += `${metric.name}${labelStr} ${metric.value}\n`;
    });

    // Add histograms (simplified)
    Object.values(this.metrics.histograms).forEach((metric: any) => {
      output += `# HELP ${metric.name} ${metric.help}\n`;
      output += `# TYPE ${metric.name} histogram\n`;
      const labelStr = this.formatLabels(metric.labels);
      output += `${metric.name}_sum${labelStr} ${metric.sum}\n`;
      output += `${metric.name}_count${labelStr} ${metric.count}\n`;
    });

    return output;
  }

  // Format a metric key including labels
  private formatKey(name: string, labels: Record<string, string>): string {
    if (Object.keys(labels).length === 0) return name;
    return `${name}{${Object.entries(labels)
      .map(([k, v]) => `${k}="${v}"`)
      .join(',')}}`;
  }

  // Format labels for Prometheus output
  private formatLabels(labels: Record<string, string>): string {
    if (Object.keys(labels).length === 0) return '';
    return `{${Object.entries(labels)
      .map(([k, v]) => `${k}="${v}"`)
      .join(',')}}`;
  }
}

// Create a singleton instance
export const metricsStore = new MetricsStore();

// Application-specific metrics
export const metrics = {
  // Page views
  recordPageView(path: string, locale: string = 'en') {
    return metricsStore.incrementCounter('page_views', 1, { path, locale });
  },

  // API requests
  recordApiRequest(endpoint: string, method: string, statusCode: number) {
    return metricsStore.incrementCounter('api_requests', 1, { 
      endpoint, 
      method, 
      status: statusCode.toString() 
    });
  },

  // API response time
  recordApiResponseTime(endpoint: string, responseTimeMs: number) {
    return metricsStore.recordHistogram('api_response_time_ms', responseTimeMs, { endpoint });
  },

  // Authentication metrics
  recordLogin(success: boolean, provider: string) {
    return metricsStore.incrementCounter('auth_login', 1, { 
      success: success.toString(), 
      provider 
    });
  },

  // Record user registrations
  recordRegistration(success: boolean) {
    return metricsStore.incrementCounter('user_registration', 1, { 
      success: success.toString() 
    });
  },

  // Set active users count
  setActiveUsers(count: number) {
    return metricsStore.setGauge('active_users', count);
  },

  // Record client-side error
  recordClientError(errorType: string, path: string) {
    return metricsStore.incrementCounter('client_errors', 1, { errorType, path });
  },

  // Record performance metrics - updated signature to handle labels parameter
  recordPerformance(metricName: string, value: number, labels: Record<string, string> = {}) {
    return metricsStore.recordHistogram('performance', value, { metric: metricName, ...labels });
  },
};

// Middleware to track API requests
export const trackApiRequest = async (req: Request, res: Response, handler: Function) => {
  const start = performance.now();
  try {
    await handler(req, res);
  } finally {
    const duration = performance.now() - start;
    metrics.recordApiRequest(
      req.url || 'unknown', 
      req.method || 'unknown',
      res.statusCode
    );
    metrics.recordApiResponseTime(req.url || 'unknown', duration);
  }
};

// Format all metrics for Prometheus
export const getFormattedMetrics = (): string => {
  return metricsStore.getMetrics();
}; 